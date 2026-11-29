# builds rich XMind fixtures (Zen content.json and XMind 8 content.xml) following the documented formats
import json, zipfile, os
os.makedirs('xm_test', exist_ok=True)
png = open('xm_test/photo.png', 'rb').read()
def T(id, title, **kw): d = {'id': id, 'title': title}; d.update(kw); return d
zen = [{
  'id': 's1', 'title': 'ورقة 1', 'class': 'sheet',
  'rootTopic': T('r', 'مشروع التسويق', structureClass='org.xmind.ui.map.unbalanced', children={
    'attached': [
      T('a1', 'الأهداف', style={'id': 'st1', 'properties': {'svg:fill': '#F59F00', 'fo:color': '#ffffff'}}, markers=[{'markerId': 'priority-1'}, {'markerId': 'task-done'}],
        notes={'plain': {'content': 'ملاحظة طويلة عن الأهداف\nسطر ثان'}}, href='https://example.com/goals',
        children={'attached': [T('b1', 'زيادة المبيعات', markers=[{'markerId': 'flag-red'}, {'markerId': 'smiley-laugh'}]), T('b2', 'رضا العملاء', labels=['مهم', 'ربع أول']), T('b3', 'التوسع', style={'properties': {'svg:fill': '#FFFFFF'}})],
                  'summary': [T('sm1', 'أهداف مالية')]},
        summaries=[{'id': 'sx1', 'range': '(0,1)', 'topicId': 'sm1'}], boundaries=[{'id': 'bd1', 'range': '(1,2)', 'title': 'نطاق العملاء'}]),
      T('a2', 'القنوات', style={'properties': {'border-line-color': '#1098AD'}}, markers=[{'markerId': 'symbol-question'}, {'markerId': 'custom-weird'}], branch='folded',
        image={'src': 'xap:resources/pic1.png', 'width': 120, 'height': 80}, children={'attached': [T('c1', 'مواقع التواصل'), T('c2', 'البريد')], 'callout': [T('co1', 'أولوية قصوى')]}),
      T('a3', 'الميزانية', markers=[{'markerId': 'people-red'}, {'markerId': 'month-jan'}], href='xmind:#a1')
    ]}),
  'relationships': [{'id': 'rel1', 'end1Id': 'b1', 'end2Id': 'c1', 'title': 'يعتمد على'}, {'id': 'rel2', 'end1Id': 'a3', 'end2Id': 'r', 'title': ''}]
}]
z = zipfile.ZipFile('xm_test/zen-rich.xmind', 'w', zipfile.ZIP_DEFLATED)
z.writestr('content.json', json.dumps(zen, ensure_ascii=False)); z.writestr('metadata.json', '{}'); z.writestr('resources/pic1.png', png); z.close()

content = '''<?xml version="1.0" encoding="UTF-8"?>
<xmap-content xmlns="urn:xmind:xmap:xmlns:content:2.0" xmlns:fo="http://www.w3.org/1999/XSL/Format" xmlns:svg="http://www.w3.org/2000/svg" xmlns:xhtml="http://www.w3.org/1999/xhtml" xmlns:xlink="http://www.w3.org/1999/xlink" version="2.0">
<sheet id="sh1"><topic id="rt" structure-class="org.xmind.ui.map.clockwise"><title>خطة الرحلة</title>
<children><topics type="attached">
 <topic id="t1" style-id="sty1"><title>الحجوزات</title>
   <marker-refs><marker-ref marker-id="priority-2"/><marker-ref marker-id="flag-green"/></marker-refs>
   <notes><plain>تذاكر وفنادق</plain></notes>
   <children><topics type="attached"><topic id="t11"><title>الطيران</title></topic><topic id="t12"><title>الفندق</title><xhtml:img xhtml:src="xap:attachments/p2.png" svg:width="100" svg:height="70"/></topic><topic id="t13"><title>السيارة</title></topic></topics>
     <topics type="summary"><topic id="ts1"><title>حجوزات رئيسية</title></topic></topics></children>
   <summaries><summary id="ss1" range="(0,1)" topic-id="ts1"/></summaries>
   <boundaries><boundary id="bb1" range="(1,2)"><title>إقامة</title></boundary></boundaries>
 </topic>
 <topic id="t2" xlink:href="https://example.org/plan"><title>الميزانية</title><marker-refs><marker-ref marker-id="smiley-cry"/><marker-ref marker-id="task-half"/></marker-refs></topic>
</topics></children>
<relationships/>
</topic>
<relationships><relationship id="rl1" end1="t11" end2="t2"><title>يكلّف</title></relationship></relationships>
<title>الورقة</title></sheet></xmap-content>'''
styles = '''<?xml version="1.0" encoding="UTF-8"?>
<xmap-styles xmlns="urn:xmind:xmap:xmlns:style:2.0" xmlns:fo="http://www.w3.org/1999/XSL/Format" xmlns:svg="http://www.w3.org/2000/svg" version="2.0"><styles>
<style id="sty1" name="" type="topic"><topic-properties svg:fill="#D6336C" fo:color="#FFFFFF" border-line-color="#AAAAAA"/></style>
</styles></xmap-styles>'''
z = zipfile.ZipFile('xm_test/legacy-rich.xmind', 'w', zipfile.ZIP_DEFLATED)
z.writestr('content.xml', content); z.writestr('styles.xml', styles); z.writestr('meta.xml', '<meta/>'); z.writestr('attachments/p2.png', png); z.close()
print('fixtures ok')
