#!/usr/bin/env python3
"""استخراج رابط البث المباشر لقناة يوتيوب (بدون yt-dlp، مكتبات بايثون القياسية فقط).

    python live_check.py @aljazeera
    python live_check.py https://www.youtube.com/@aljazeera
    python live_check.py UCNye-wNBqNL5ZzHSJj3l8Bg
    python live_check.py @aljazeera --save-thumb
"""
import argparse
import html
import json
import re
import sys
import urllib.error
import urllib.request

UA = ("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 "
      "(KHTML, like Gecko) Chrome/124.0 Safari/537.36")


class ChannelError(Exception):
    pass


def channel_live_page(arg: str) -> str:
    arg = arg.strip().rstrip("/")
    if arg.startswith("http"):
        base = arg
        for suffix in ("/live", "/videos", "/streams", "/featured"):
            if base.endswith(suffix):
                base = base[: -len(suffix)]
        return base + "/live"
    if arg.startswith("@"):
        return f"https://www.youtube.com/{arg}/live"
    if arg.startswith("UC") and len(arg) == 24:
        return f"https://www.youtube.com/channel/{arg}/live"
    return f"https://www.youtube.com/@{arg}/live"


def _fetch(url: str) -> str:
    req = urllib.request.Request(url, headers={
        "User-Agent": UA, "Accept-Language": "en-US,en;q=0.9",
        "Cookie": "CONSENT=YES+1; SOCS=CAI"})
    try:
        with urllib.request.urlopen(req, timeout=25) as r:
            return r.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as e:
        if e.code == 404:
            raise ChannelError("لم يتم العثور على القناة، تأكد من الاسم أو الرابط.")
        raise ChannelError(f"خطأ من يوتيوب (HTTP {e.code})")
    except OSError as e:
        raise ChannelError(f"تعذر الاتصال بيوتيوب: {e}")


def _meta(page: str, prop: str):
    m = re.search(r'<meta property="%s" content="([^"]*)"' % re.escape(prop), page)
    return html.unescape(m.group(1)) if m else None


def get_live_info(arg: str):
    """يرجع dict بمعلومات البث، أو None إذا لا يوجد بث."""
    # يوتيوب يرجع أحيانا نسخة ناقصة من الصفحة (canonical = undefined)؛ نعيد المحاولة
    for _ in range(6):
        page = _fetch(channel_live_page(arg))
        canon = re.search(r'<link rel="canonical" href="([^"]+)"', page)
        url = html.unescape(canon.group(1)) if canon else ""
        if url.startswith("http"):
            break
    else:
        raise ChannelError("تعذر التحقق من حالة البث الآن، حاول مرة أخرى.")
    if "watch?v=" not in url:
        return None  # صفحة القناة نفسها = لا يوجد بث
    # الصفحة قد تعرض آخر بث منتهٍ؛ نتأكد أن البث مباشر الآن
    if not re.search(r'"isLiveNow"\s*:\s*true', page):
        return None
    vid = url.split("watch?v=")[1].split("&")[0]
    owner = re.search(r'"ownerChannelName"\s*:\s*"((?:[^"\\]|\\.)*)"', page)
    name = json.loads('"%s"' % owner.group(1)) if owner else None
    thumb = (_meta(page, "og:image") or f"https://i.ytimg.com/vi/{vid}/maxresdefault.jpg").split("?")[0]
    return {"channel": name, "title": _meta(page, "og:title"),
            "webpage_url": f"https://www.youtube.com/watch?v={vid}",
            "thumbnail": thumb, "id": vid}


def main():
    p = argparse.ArgumentParser(description="استخراج رابط البث المباشر لقناة يوتيوب")
    p.add_argument("channel", help="@handle أو رابط القناة أو معرّف UC...")
    p.add_argument("--save-thumb", action="store_true", help="حفظ صورة البث")
    args = p.parse_args()
    try:
        info = get_live_info(args.channel)
    except ChannelError as e:
        sys.exit(f"❌ {e}")
    if info is None:
        print("📴 لا يوجد بث حاليا")
        return
    print("🔴 البث المباشر متاح الآن")
    print(f"اسم القناة   : {info['channel']}")
    print(f"عنوان البث   : {info['title']}")
    print(f"رابط البث    : {info['webpage_url']}")
    print(f"صورة البث    : {info['thumbnail']}")
    if args.save_thumb:
        fname = f"{info['id']}.jpg"
        urllib.request.urlretrieve(info["thumbnail"], fname)
        print(f"تم حفظ الصورة: {fname}")


if __name__ == "__main__":
    main()
