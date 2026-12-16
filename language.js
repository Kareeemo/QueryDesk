import {arabic,explanations} from './ar.js'
import ui from './ui-ar.js'
import {tasks,groups} from './tasks.js'
import {bank} from './bank.js'
import {concepts,intro,lessons} from './lessons.js'
const dict=new Map(Object.entries(ui))
const set=(k,v)=>dict.set(k,v)
const add=`
1 → many|واحد إلى متعدد
SQL refresher|مراجعة SQL
Views|العروض
Indexes & pages|الفهارس والصفحات
MongoDB basics|أساسيات MongoDB
MongoDB CRUD|عمليات MongoDB
Close ×|إغلاق ×
Close|إغلاق
Task|التمرين
fast set|المسار السريع
weak set|نقاط الضعف
stars set|المحفوظات
empty|فارغة
checks|فحوص
rows|صفوف
row|صف
checked|فحص آلي
self-checked|تقييم ذاتي
exam|امتحان
Paper answer|الإجابة الورقية
Missing syntax|الجزء الناقص
Drag to resize|اسحب لتغيير الحجم
Score for question|درجة السؤال
Required constructs|الصياغة المطلوبة
Include|أضف
Callable|دالة قابلة للاستدعاء
Define the named PL/pgSQL function with an integer input and a numeric count.|عرّف الدالة بالاسم المطلوب ومعامل صحيح وأعد العدد.
Function tests|اختبارات الدالة
Table constraints|قيود الجدول
Check the primary key, uniqueness, foreign key and requested checks.|راجع المفتاح الأساسي والفريد والأجنبي والقيود المطلوبة.
Live and stored objects|العرض العادي والمادي
Create both named views and leave them in place.|أنشئ العرضين بالاسمين المطلوبين ولا تحذفهما.
View exists|وجود العرض
in the exercise database.|في قاعدة بيانات التمرين.
View follows new rows|العرض يشمل البيانات الجديدة
Check the filter in the saved query itself.|راجع شرط التصفية داخل تعريف العرض.
Second department and amount|قسم ومبلغ آخران
Apply the parameters to the requested department only.|طبّق المعاملات على القسم المطلوب فقط.
Object validation|فحص الكائن
Plan output|مخرجات الخطة
Inspect the same search before and after indexing, or the requested composite plan.|افحص البحث نفسه قبل الفهرسة وبعدها أو راجع الخطة المركبة المطلوبة.
Index column order|ترتيب أعمدة الفهرس
Index directory|أنشئ فهرسًا على directory
Output on sample data|الناتج على بيانات المثال
Check column sequence, filters and requested sorting.|راجع ترتيب الأعمدة والشروط والترتيب المطلوب.
Use the requested field names.|استخدم أسماء الحقول المطلوبة.
Return only the requested result sets.|أعد النتائج المطلوبة فقط.
Additional records|سجلات إضافية
Use the data and parameters. The answer changed when new records were added.|استخدم البيانات والمعاملات. اختلف الناتج عند إضافة سجلات.
Expected|المتوقع
received|الناتج
Use the input in WHERE.|استخدم المدخل في WHERE.
Open a topic for a complete example. Use the lab numbers to keep the languages separate.|افتح أي موضوع لعرض مثال كامل. انتبه لاختلاف اللغة بين المعامل.
PostgreSQL essentials · replacing Oracle habits|أساسيات PostgreSQL وبدائل صياغة Oracle
NoSQL essentials|أساسيات NoSQL
id int, email text, dept_id int. No initial indexes. IDs 1 to 20000, dept_id = id % 50.|الحقول id وdept_id أعداد صحيحة وemail نص. لا توجد فهارس أولية. الأرقام من 1 إلى 20000 ورقم القسم باقي قسمة الرقم على 50.
`
for(const line of add.trim().split('\n'))set(...line.split('|'))
const labInfo=['تخزن الجداول سجلات في صفوف وخصائص في أعمدة. اختر الأعمدة ثم الجدول ثم الشروط.','العرض استعلام له اسم. يعكس العرض العادي البيانات الحالية، وتحفظ النسخة المادية النتائج إلى حين تحديثها.','تضيف PL/pgSQL المتغيرات والقرارات إلى SQL. استخدم DO للتنفيذ مرة واحدة، والدالة لحساب متكرر والإجراء لتنفيذ عملية.','توضح الخطة طريقة الوصول للصفوف، ويساعد الفهرس على البحث، ويحدد تقسيم الصفحات عدد النتائج المعروضة.','يربط Hibernate كائنات Java بالصفوف. حدد الكيانات ونوع العلاقة والطرف الذي يحمل المفتاح الأجنبي.','تحتوي المجموعة على مستندات. في find يحدد المعامل الأول المستندات والثاني الحقول.','في mongosh اختر المجموعة ثم طريقة الإضافة أو القراءة أو التعديل أو الحذف أو التجميع.']
intro.forEach((s,i)=>set(s,labInfo[i]))
for(const [i,t] of tasks.entries()){
 const [name,concept,demo,first,second,q,h,exam,result]=arabic[i],l=lessons[i]
 set(t.title,(t.title.match(/^\d+ · /)?.[0]||'')+name)
 set(concepts[i],concept);set(l.question,demo);set(l.first,first);set(l.second,second)
 set(t.q,q);set(t.h,h);set(bank[i].q,exam);set(l.expect,result)
 set(t.why,explanations[i])
}
for(let i=1;i<=10;i++)set('Lab '+i,'المعمل '+i)
const keys=[...dict.keys()].sort((a,b)=>b.length-a.length)
const regex=new RegExp('(?<![A-Za-z])(?:'+keys.map(k=>k.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('|')+')(?![A-Za-z])','g')
let ar=false
try{ar=localStorage.getItem('querydesk.language')==='ar'}catch{}
export const isArabic=()=>ar
function translate(s){
 if(dict.has(s))return dict.get(s)
 if(s.startsWith('Database → collection'))return 'قاعدة بيانات ثم مجموعة ثم مستند ثم حقل. لكل مستند BSON مفتاح فريد _id. تقابل المجموعة الجدول والمستند الصف. ضمّن البيانات الصغيرة التي تُقرأ معًا واستخدم المراجع للبيانات المشتركة أو المستقلة.'
 if(s.startsWith('SQL is useful'))return 'تدعم SQL الربط والقيود العلائقية. تشمل NoSQL المستندات والمفتاح والقيمة والأعمدة الواسعة والرسوم البيانية. التوسع الرأسي يزيد موارد خادم واحد والأفقي يضيف خوادم.'
 if(s.startsWith('During a network'))return 'عند انقسام الشبكة تفرض CAP مفاضلة بين اتساق أحدث قيمة والتوافر. تعني ACID الذرية والاتساق والعزل والديمومة. تعني BASE التوافر الأساسي والحالة المرنة والاتساق النهائي. يدعم MongoDB المعاملات وضبط ضمانات القراءة والكتابة، وينتظر خيار majority إقرار الأغلبية.'
 return s.replace(/(\d+) min left/g,"$1 دقيقة متبقية").replace(regex,k=>dict.get(k)).replace(/(\d+) min\b/g,'$1 دقيقة').replace(/→/g,'←')
}
export const tr=s=>ar?translate(s):s
const originals=new WeakMap()
const skip='script,style,pre,code,textarea,.CodeMirror,.CodeMirror-hints,svg,td,[data-do="language"]'
function update(n){
 if(n.nodeType===3){
  if(!n.parentElement||n.parentElement.closest(skip)||!n.data.trim())return
  const old=originals.get(n)
  const src=old?.value===n.data?old.src:n.data
  const value=ar?src.replace(src.trim(),()=>translate(src.trim())):src
  if(value!==n.data)n.data=value
  originals.set(n,{src,value})
 }else if(n.nodeType===1&&!n.closest(skip)){
  for(const attr of ['title','placeholder','aria-label']){
   const a=n.getAttributeNode(attr)
   if(!a)continue
   const old=originals.get(a),src=old?.value===a.value?old.src:a.value,value=tr(src)
   if(a.value!==value)a.value=value
   originals.set(a,{src,value})
  }
  for(const child of n.childNodes)update(child)
 }
}
function apply(){
 document.documentElement.lang=ar?'ar':'en'
 document.documentElement.dir=ar?'rtl':'ltr'
 document.title=ar?'Query Desk | تدريب قواعد البيانات':'Query Desk • DBMS practice'
 for(const b of document.querySelectorAll('[data-do="language"]'))b.textContent=ar?'English':'العربية'
 update(document.body)
}
export function toggle(){
 ar=!ar
 try{localStorage.setItem('querydesk.language',ar?'ar':'en')}catch{}
 apply()
}
apply()
new MutationObserver(records=>{
 if(!ar)return
 for(const rec of records){
 if(rec.target.parentElement?.closest(skip))continue
 if(rec.type==='childList'){for(const n of rec.addedNodes)update(n)}
 else update(rec.target)
 }
}).observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['title','aria-label','placeholder']})
