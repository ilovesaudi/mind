#!/usr/bin/env python3
"""استخراج رابط البث المباشر لقناة يوتيوب.

الاستخدام:
    pip install yt-dlp
    python live_check.py @aljazeera
    python live_check.py https://www.youtube.com/@aljazeera
    python live_check.py UCNye-wNBqNL5ZzHSJj3l8Bg      # معرّف القناة
    python live_check.py @aljazeera --save-thumb       # يحفظ صورة البث
    python live_check.py @aljazeera --stream-url       # يطبع رابط m3u8 المباشر أيضا
"""
import argparse
import sys
import urllib.request

import yt_dlp


def channel_live_page(arg: str) -> str:
    """يحوّل المدخل إلى صفحة /live الخاصة بالقناة."""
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


def get_live_info(arg: str):
    """يرجع معلومات البث أو None إذا لا يوجد بث."""
    import os
    opts = {"quiet": True, "no_warnings": True, "skip_download": True}
    # يوتيوب قد يحظر عناوين الخوادم؛ ملف الكوكيز يحل المشكلة (YT_COOKIES=/path/cookies.txt)
    if os.environ.get("YT_COOKIES"):
        opts["cookiefile"] = os.environ["YT_COOKIES"]
    with yt_dlp.YoutubeDL(opts) as ydl:
        try:
            info = ydl.extract_info(channel_live_page(arg), download=False)
        except yt_dlp.utils.DownloadError as e:
            msg = str(e).lower()
            if any(k in msg for k in ("not currently live", "does not have a live", "live stream recording is not available", "no video")):
                return None
            if "404" in msg or "not exist" in msg or "unavailable" in msg:
                raise SystemExit("❌ لم يتم العثور على القناة، تأكد من الاسم أو الرابط.")
            raise SystemExit(f"❌ خطأ: {e}")
    if not info or not info.get("is_live"):
        return None
    return info


def main():
    p = argparse.ArgumentParser(description="استخراج رابط البث المباشر لقناة يوتيوب")
    p.add_argument("channel", help="@handle أو رابط القناة أو معرّف القناة UC...")
    p.add_argument("--save-thumb", action="store_true", help="حفظ صورة البث في ملف")
    p.add_argument("--stream-url", action="store_true", help="طباعة رابط التشغيل المباشر (m3u8)")
    args = p.parse_args()

    info = get_live_info(args.channel)
    if info is None:
        print("📴 لا يوجد بث حاليا")
        return

    print("🔴 البث المباشر متاح الآن")
    print(f"اسم القناة   : {info.get('channel') or info.get('uploader')}")
    print(f"عنوان البث   : {info.get('title')}")
    print(f"رابط البث    : {info.get('webpage_url')}")
    print(f"صورة البث    : {info.get('thumbnail')}")
    if info.get("concurrent_view_count") is not None:
        print(f"المشاهدون    : {info['concurrent_view_count']:,}")
    if args.stream_url and info.get("url"):
        print(f"رابط التشغيل : {info['url']}")

    if args.save_thumb and info.get("thumbnail"):
        fname = f"{info.get('id', 'live')}.jpg"
        urllib.request.urlretrieve(info["thumbnail"], fname)
        print(f"تم حفظ الصورة: {fname}")


if __name__ == "__main__":
    sys.exit(main())
