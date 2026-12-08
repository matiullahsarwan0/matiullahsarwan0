(()=>{const $=id=>document.getElementById(id),cfg=window.SARWAN_CONFIG||{};let db,user,role="student",exams=[],studentsCache=[],editingExamId=null,current=null,answers={},stream=null,interval=null,left=0,lang="ps",submitting=false,studentLiveRoom=null,liveMonitorTimer=null,liveRooms=new Map(),liveConnecting=new Set(),liveReconnectTimers=new Map(),liveLoading=false;
const tr={ps:{welcome:"ښه راغلاست!",intro:"د آنلاین امتحانونو او زده‌کوونکو د مدیریت مرکز",login:"ننوتل",register:"د زده‌کوونکي ثبت",dashboard:"ډشبورډ",exams:"امتحانونه",create:"نوی امتحان",results:"پایلې",start:"پیل",finish:"امتحان ختمول",logout:"وتل",admin:"مدیر",student:"زده‌کوونکی",available:"شته امتحانونه",none:"اوس مهال امتحان نشته"},fa:{welcome:"خوش آمدید!",intro:"مرکز مدیریت امتحان‌های آنلاین",login:"ورود",register:"ثبت‌نام شاگرد",dashboard:"داشبورد",exams:"امتحان‌ها",create:"امتحان جدید",results:"نتایج",start:"شروع",finish:"پایان امتحان",logout:"خروج",admin:"مدیر",student:"شاگرد",available:"امتحان‌های موجود",none:"فعلاً امتحانی موجود نیست"},en:{welcome:"Welcome!",intro:"Online examination and student management center",login:"Sign in",register:"Student registration",dashboard:"Dashboard",exams:"Exams",create:"New exam",results:"Results",start:"Start",finish:"Finish exam",logout:"Log out",admin:"Admin",student:"Student",available:"Available exams",none:"No exams available"}};
const t=k=>tr[lang][k]||k;
const uiText={
"د ډیټابیس د فعالولو لپاره config.js او schema.sql تنظیم کړئ.":"Configure config.js and schema.sql to connect the database.",
"ننوتل":"Sign in","پاسورډ":"Password","د شاګردانو حسابونه":"Student Accounts","حسابونه یوازې مدیر له ډشبورډ څخه جوړوي.":"Accounts can only be created by the administrator from the dashboard.",
"د سرتیفیکټ تصدیق":"Certificate Verification","د سرتیفیکټ آنلاین تصدیق":"Online Certificate Verification",
"د سرتیفیکټ د ثبت شمېره":"Certificate Registration Number","سرتیفیکټ تصدیق کړه":"Verify Certificate",
"نوی شاګرد جوړول":"Create New Student","د شاګرد ID — دلته خپل ID ولیکئ":"Student ID — enter the ID here",
"د شاګرد بشپړ نوم":"Student Full Name","د پلار نوم":"Father's Name","د شاګرد ایمیل":"Student Email",
"موقتي پاسورډ (لږ تر لږه ۸ توري)":"Temporary Password (at least 8 characters)","شاګرد جوړول":"Create Student",
"د امتحان پیل نېټه":"Exam Start Date","د امتحان د پیل نېټه":"Exam Start Date","د امتحان د پیل مشخص وخت":"Exact Exam Start Time",
"کوم شاګردان دا امتحان ورکړي؟":"Which students should take this exam?","پوښتنه ورزیاتول":"Add Question",
"د دې پوښتنې نمرې":"Marks for this question","سم ځواب":"Correct Answer","پوښتنه":"Question",
"د Word پوښتنې واردول":"Import Word Questions","د Word فایل (.docx) انتخاب کړئ (اختیاري)":"Choose Word file (.docx) (optional)",
"یا د Word متن دلته کاپي او پیسټ کړئ":"Or paste Word text here","پوښتنې وګوره":"Preview Questions","ټولې پوښتنې واردول":"Import All Questions",
"ژوندۍ کمرې":"Live Cameras","د امتحانونو ژوندۍ کمرې":"Live Exam Cameras","تازه کول":"Refresh",
"د شاګردانو لېست":"Student List","لېست تازه کول":"Refresh List","د شاګردانو لېست لوستل کېږي...":"Loading student list...",
"د شاګردانو لېست ونه لوستل شو: ":"Could not load student list: ","تر اوسه د شاګردانو حسابونه ونه موندل شول.":"No student accounts found yet.",
"نوم ایډیټ":"Edit Name","شاګرد حذفول":"Delete Student","امتحان ایډیټ":"Edit Exam","امتحان حذفول":"Delete Exam",
"شته امتحانونه":"Available Exams","نوی امتحان":"New Exam","پایلې":"Results","امتحانونه":"Exams",
"د امتحانونو او زده‌کوونکو د مدیریت مرکز":"Online examination and student management center",
"ښه راغلاست!":"Welcome!","ډشبورډ":"Dashboard","د شاګردانو لېست پورته کېږي...":"Loading students...",
"د Word لوستلو کتابتون پورته نه شو؛ متن کاپي او پیسټ کړئ.":"Word reader failed to load; copy and paste the text instead.",
"کمره فعاله کړه (اختیاري)":"Enable Camera (optional)","امتحان ختمول":"Finish Exam","امتحان":"Exam",
"کمره اختیاري ده. که اجازه ورکړئ، مدیر به ژوندۍ ویډیو وویني؛ که اجازه ورنه کړئ، امتحان به عادي روان وي. ویډیو نه ثبتېږي او نه ذخیره کېږي.":"Camera access is optional. If allowed, the administrator can view the live video. The exam works normally without camera access. Video is not recorded or stored.",
"کمره به د امتحان تر پای پورې فعاله وي.":"The camera remains active until the exam ends.",
"د امتحان نوم، د پیل نېټه او وخت ولیکئ.":"Enter the exam title, start date, and time.",
"لږ تر لږه یو شاګرد د دې امتحان لپاره وټاکئ.":"Select at least one student for this exam.",
"یوازې مدیر شاګرد جوړولی شي.":"Only an administrator can create students.",
"یوازې مدیر امتحان جوړولی شي.":"Only an administrator can create exams.",
"یوازې مدیر پوښتنه ثبتولی شي.":"Only an administrator can add questions.",
"دا برخه یوازې د زده‌کوونکو لپاره ده.":"This section is for students only.",
"امتحان مو په بریالیتوب وسپاره. پایله به مدیر وګوري.":"Your exam was submitted successfully. The administrator will review the result.",
"خپل سرتیفیکټ د QR Code سره وګورئ او چاپ یې کړئ":"View and print your certificate with QR code",
"Excel فایل ښکته کول":"Download Excel file","د امتحانونو ژوندۍ کمرې":"Live Exam Cameras",
"د پیل وخت: ":"Start time: ","امتحان لا نه دی پیل شوی":"The exam has not started yet",
"د امتحان د پیل وخت باید راتلونکی وخت وي.":"The exam start time must be in the future.",
"د امتحان موده باید له ۱ تر ۳۰۰ دقیقو وي.":"Exam duration must be between 1 and 300 minutes.",
"د پوښتنې نمرې باید له ۱ تر ۱۰۰۰ پورې بشپړې شمېرې وي.":"Question marks must be a whole number from 1 to 1000."
};
const uiDari={
"د ډیټابیس د فعالولو لپاره config.js او schema.sql تنظیم کړئ.":"برای فعال‌سازی دیتابیس، فایل‌های config.js و schema.sql را تنظیم کنید.",
"ننوتل":"ورود","پاسورډ":"رمز عبور","د شاګردانو حسابونه":"حساب‌های شاگردان","حسابونه یوازې مدیر له ډشبورډ څخه جوړوي.":"حساب‌ها فقط توسط مدیر از داشبورد ایجاد می‌شوند.",
"د سرتیفیکټ تصدیق":"تأیید سرتیفیکیت","د سرتیفیکټ آنلاین تصدیق":"تأیید آنلاین سرتیفیکیت",
"د سرتیفیکټ د ثبت شمېره":"شماره ثبت سرتیفیکیت","سرتیفیکټ تصدیق کړه":"تأیید سرتیفیکیت",
"نوی شاګرد جوړول":"ایجاد شاگرد جدید","د شاګرد ID — دلته خپل ID ولیکئ":"شناسه شاگرد — شناسه را اینجا وارد کنید",
"د شاګرد بشپړ نوم":"نام کامل شاگرد","د پلار نوم":"نام پدر","د شاګرد ایمیل":"ایمیل شاگرد",
"موقتي پاسورډ (لږ تر لږه ۸ توري)":"رمز عبور موقت (حداقل ۸ حرف)","شاګرد جوړول":"ایجاد شاگرد",
"د امتحان پیل نېټه":"تاریخ شروع امتحان","د امتحان د پیل نېټه":"تاریخ شروع امتحان","د امتحان د پیل مشخص وخت":"زمان دقیق شروع امتحان",
"کوم شاګردان دا امتحان ورکړي؟":"کدام شاگردان این امتحان را بدهند؟","پوښتنه ورزیاتول":"افزودن پرسش",
"د دې پوښتنې نمرې":"نمره این پرسش","سم ځواب":"پاسخ درست","پوښتنه":"پرسش",
"د Word پوښتنې واردول":"وارد کردن پرسش‌های Word","د Word فایل (.docx) انتخاب کړئ (اختیاري)":"فایل Word (.docx) را انتخاب کنید (اختیاری)",
"یا د Word متن دلته کاپي او پیسټ کړئ":"یا متن Word را اینجا کاپی و درج کنید","پوښتنې وګوره":"پیش‌نمایش پرسش‌ها","ټولې پوښتنې واردول":"وارد کردن همه پرسش‌ها",
"ژوندۍ کمرې":"کمره‌های زنده","د امتحانونو ژوندۍ کمرې":"کمره‌های زنده امتحان","تازه کول":"تازه‌سازی",
"د شاګردانو لېست":"فهرست شاگردان","لېست تازه کول":"تازه‌سازی فهرست","د شاګردانو لېست لوستل کېږي...":"فهرست شاگردان در حال بارگذاری است...",
"د شاګردانو لېست ونه لوستل شو: ":"فهرست شاگردان بارگذاری نشد: ","تر اوسه د شاګردانو حسابونه ونه موندل شول.":"هنوز حساب شاگردی پیدا نشد.",
"نوم ایډیټ":"ویرایش نام","شاګرد حذفول":"حذف شاگرد","امتحان ایډیټ":"ویرایش امتحان","امتحان حذفول":"حذف امتحان",
"شته امتحانونه":"امتحان‌های موجود","نوی امتحان":"امتحان جدید","پایلې":"نتایج","امتحانونه":"امتحان‌ها",
"د امتحانونو او زده‌کوونکو د مدیریت مرکز":"مرکز مدیریت امتحان‌های آنلاین و شاگردان",
"ښه راغلاست!":"خوش آمدید!","ډشبورډ":"داشبورد","د شاګردانو لېست پورته کېږي...":"فهرست شاگردان در حال بارگذاری است...",
"د Word لوستلو کتابتون پورته نه شو؛ متن کاپي او پیسټ کړئ.":"کتابخانه خواندن Word بارگذاری نشد؛ متن را کاپی و درج کنید.",
"کمره فعاله کړه (اختیاري)":"فعال‌سازی کمره (اختیاری)","امتحان ختمول":"پایان امتحان","امتحان":"امتحان",
"کمره اختیاري ده. که اجازه ورکړئ، مدیر به ژوندۍ ویډیو وویني؛ که اجازه ورنه کړئ، امتحان به عادي روان وي. ویډیو نه ثبتېږي او نه ذخیره کېږي.":"استفاده از کمره اختیاری است. در صورت اجازه، مدیر تصویر زنده را می‌بیند؛ بدون اجازه نیز امتحان عادی ادامه می‌یابد. ویدیو ضبط یا ذخیره نمی‌شود.",
"کمره به د امتحان تر پای پورې فعاله وي.":"کمره تا پایان امتحان فعال می‌ماند.",
"د امتحان نوم، د پیل نېټه او وخت ولیکئ.":"نام، تاریخ و زمان شروع امتحان را وارد کنید.",
"لږ تر لږه یو شاګرد د دې امتحان لپاره وټاکئ.":"حداقل یک شاگرد را برای این امتحان انتخاب کنید.",
"یوازې مدیر شاګرد جوړولی شي.":"فقط مدیر می‌تواند شاگرد ایجاد کند.",
"یوازې مدیر امتحان جوړولی شي.":"فقط مدیر می‌تواند امتحان ایجاد کند.",
"یوازې مدیر پوښتنه ثبتولی شي.":"فقط مدیر می‌تواند پرسش ثبت کند.",
"دا برخه یوازې د زده‌کوونکو لپاره ده.":"این بخش مخصوص شاگردان است.",
"امتحان مو په بریالیتوب وسپاره. پایله به مدیر وګوري.":"امتحان شما با موفقیت ارسال شد. مدیر نتیجه را بررسی خواهد کرد.",
"خپل سرتیفیکټ د QR Code سره وګورئ او چاپ یې کړئ":"سرتیفیکیت خود را همراه با QR Code مشاهده و چاپ کنید",
"Excel فایل ښکته کول":"دانلود فایل Excel","د پیل وخت: ":"زمان شروع: ","امتحان لا نه دی پیل شوی":"امتحان هنوز شروع نشده است",
"د امتحان د پیل وخت باید راتلونکی وخت وي.":"زمان شروع امتحان باید در آینده باشد.",
"د امتحان موده باید له ۱ تر ۳۰۰ دقیقو وي.":"مدت امتحان باید بین ۱ تا ۳۰۰ دقیقه باشد.",
"د پوښتنې نمرې باید له ۱ تر ۱۰۰۰ پورې بشپړې شمېرې وي.":"نمره پرسش باید عدد کامل بین ۱ تا ۱۰۰۰ باشد."
};
Object.assign(uiText,{"د سرتیفیکټ تصدیق":"Certificate Verification","د سرتیفیکټ آنلاین تصدیق":"Online Certificate Verification","هر څوک کولای شي د سرتیفیکټ د ثبت شمېره دلته ولیکي او د شاګرد نوم، د پلار نوم او د کورس معلومات په رسمي ډول تصدیق کړي. د اکاډمۍ حساب ته ننوتل اړین نه دي.":"Anyone can enter a certificate registration number here to officially verify the student's name, father's name, and course. No academy account is required.","سرتیفیکټ تصدیق کړه":"Verify Certificate","د شاګردانو حسابونه":"Student Accounts","حسابونه یوازې مدیر له ډشبورډ څخه جوړوي.":"Accounts can only be created by the administrator from the dashboard.","رول":"Role","امتحانونه":"Exams","پایلې":"Results","امنیت":"Security","شاګردان":"Students","د شاګردانو بشپړ نوم":"Student Full Name","د شاګرد ID، لکه 1001":"Student ID, e.g. 1001","د امتحان د پیل نېټه":"Exam Start Date","د امتحان د پیل مشخص وخت":"Exact Exam Start Time","د Word پوښتنې واردول":"Import Word Questions","ژوندۍ کمرې":"Live Cameras","د شاګردانو لېست":"Student List","د شاګردانو لېست پورته کېږي...":"Loading student list...","د شاګردانو لېست ونه لوستل شو: ":"Could not load student list: ","د شاګردانو لېست لوستل کېږي...":"Loading student list...","د امتحانونو ژوندۍ کمرې":"Live Exam Cameras","یوازې د روانو امتحانونو ژوندۍ ویډیوګانې. ویډیو نه ثبتېږي او نه ذخیره کېږي.":"Live video from active exams only. Video is not recorded or stored.","د فعالو امتحانونو انتظار...":"Waiting for active exams...","لېست لا نه دی پورته شوی.":"The list has not loaded yet.","کوم امتحان ته پوښتنې اضافه شي؟":"Which exam should receive the questions?","په Word کې متن کاپي او لاندې خانه کې یې پیسټ کړئ. هره پوښتنه په تشه کرښه جلا کړئ. د پوښتنې، څلورو انتخابونو، سم ځواب او نمرو لپاره لاندې بڼه وکاروئ.":"Copy the text from Word and paste it below. Separate each question with a blank line. Use the format below for the question, four options, correct answer, and marks.","یوازې د Word .docx فایل منل کېږي.":"Only Word .docx files are accepted.","د Word فایل ولوستل شو؛ پوښتنې وګورئ او بیا یې وارد کړئ.":"The Word file was read. Review the questions, then import them.","لومړی پوښتنې او ځوابونه په خانه کې ولیکئ یا کاپي کړئ.":"First type or paste the questions and answers into the box.","د واردولو مخکې دا ستونزې اصلاح کړئ:":"Fix these issues before importing:","ټولې پوښتنې سمې وپېژندل شوې. اوس یې ټاکلي امتحان ته واردولی شئ.":"All questions were recognized. You can now import them into the selected exam.","کمره اختیاري ده. که اجازه ورکړئ، مدیر به ژوندۍ ویډیو وویني؛ که اجازه ورنه کړئ، امتحان به عادي روان وي. ویډیو نه ثبتېږي او نه ذخیره کېږي.":"Camera access is optional. If allowed, the administrator can view the live video. The exam works normally without camera access. Video is not recorded or stored.","کمره فعاله کړه (اختیاري)":"Enable Camera (optional)","کمره به د امتحان تر پای پورې فعاله وي.":"The camera will remain active until the exam ends.","د امتحان نوم، د پیل نېټه او وخت ولیکئ.":"Enter the exam name, start date, and time.","لږ تر لږه یو شاګرد د دې امتحان لپاره وټاکئ.":"Select at least one student for this exam.","امتحان مو په بریالیتوب وسپاره. پایله به مدیر وګوري.":"Your exam was submitted successfully. The administrator will review the result.","د سرتیفیکټ د ثبت شمېره":"Certificate Registration Number","آنلاین تصدیق":"Online Verification","Title":"Title","Subject":"Subject","Duration (minutes)":"Duration (minutes)"});
Object.assign(uiDari,{"د سرتیفیکټ تصدیق":"تأیید سرتیفیکیت","د سرتیفیکټ آنلاین تصدیق":"تأیید آنلاین سرتیفیکیت","هر څوک کولای شي د سرتیفیکټ د ثبت شمېره دلته ولیکي او د شاګرد نوم، د پلار نوم او د کورس معلومات په رسمي ډول تصدیق کړي. د اکاډمۍ حساب ته ننوتل اړین نه دي.":"همه می‌توانند شماره ثبت سرتیفیکیت را اینجا وارد کرده و نام شاگرد، نام پدر و معلومات کورس را به‌گونه رسمی تأیید کنند. ورود به حساب آکادمی لازم نیست.","سرتیفیکټ تصدیق کړه":"تأیید سرتیفیکیت","د شاګردانو حسابونه":"حساب‌های شاگردان","حسابونه یوازې مدیر له ډشبورډ څخه جوړوي.":"حساب‌ها تنها توسط مدیر از داشبورد ایجاد می‌شوند.","رول":"نقش","امتحانونه":"امتحان‌ها","پایلې":"نتایج","امنیت":"امنیت","شاګردان":"شاگردان","د شاګردانو بشپړ نوم":"نام کامل شاگرد","د شاګرد ID، لکه 1001":"شناسه شاگرد، مانند 1001","د امتحان د پیل نېټه":"تاریخ شروع امتحان","د امتحان د پیل مشخص وخت":"زمان دقیق شروع امتحان","د Word پوښتنې واردول":"وارد کردن پرسش‌های Word","ژوندۍ کمرې":"کمره‌های زنده","د شاګردانو لېست":"فهرست شاگردان","د شاګردانو لېست پورته کېږي...":"فهرست شاگردان در حال بارگذاری است...","د شاګردانو لېست ونه لوستل شو: ":"فهرست شاگردان بارگذاری نشد: ","د شاګردانو لېست لوستل کېږي...":"فهرست شاگردان در حال بارگذاری است...","د امتحانونو ژوندۍ کمرې":"کمره‌های زنده امتحان","یوازې د روانو امتحانونو ژوندۍ ویډیوګانې. ویډیو نه ثبتېږي او نه ذخیره کېږي.":"فقط تصویر زنده امتحان‌های فعال. ویدیو ضبط یا ذخیره نمی‌شود.","د فعالو امتحانونو انتظار...":"در انتظار امتحان‌های فعال...","لېست لا نه دی پورته شوی.":"فهرست هنوز بارگذاری نشده است.","کوم امتحان ته پوښتنې اضافه شي؟":"پرسش‌ها به کدام امتحان اضافه شوند؟","په Word کې متن کاپي او لاندې خانه کې یې پیسټ کړئ. هره پوښتنه په تشه کرښه جلا کړئ. د پوښتنې، څلورو انتخابونو، سم ځواب او نمرو لپاره لاندې بڼه وکاروئ.":"متن را از Word کاپی کرده و در خانه زیر درج کنید. هر پرسش را با یک خط خالی جدا سازید. برای پرسش، چهار گزینه، پاسخ درست و نمره از قالب زیر استفاده کنید.","یوازې د Word .docx فایل منل کېږي.":"فقط فایل Word با فرمت .docx پذیرفته می‌شود.","د Word فایل ولوستل شو؛ پوښتنې وګورئ او بیا یې وارد کړئ.":"فایل Word خوانده شد؛ پرسش‌ها را بررسی کرده و سپس وارد کنید.","لومړی پوښتنې او ځوابونه په خانه کې ولیکئ یا کاپي کړئ.":"نخست پرسش‌ها و پاسخ‌ها را در خانه بنویسید یا کاپی کنید.","د واردولو مخکې دا ستونزې اصلاح کړئ:":"پیش از وارد کردن، این موارد را اصلاح کنید:","ټولې پوښتنې سمې وپېژندل شوې. اوس یې ټاکلي امتحان ته واردولی شئ.":"همه پرسش‌ها شناسایی شدند. اکنون می‌توانید آن‌ها را به امتحان انتخاب‌شده وارد کنید.","کمره اختیاري ده. که اجازه ورکړئ، مدیر به ژوندۍ ویډیو وویني؛ که اجازه ورنه کړئ، امتحان به عادي روان وي. ویډیو نه ثبتېږي او نه ذخیره کېږي.":"استفاده از کمره اختیاری است. در صورت اجازه، مدیر تصویر زنده را می‌بیند؛ بدون اجازه نیز امتحان عادی ادامه می‌یابد. ویدیو ضبط یا ذخیره نمی‌شود.","کمره فعاله کړه (اختیاري)":"فعال‌سازی کمره (اختیاری)","کمره به د امتحان تر پای پورې فعاله وي.":"کمره تا پایان امتحان فعال می‌ماند.","د امتحان نوم، د پیل نېټه او وخت ولیکئ.":"نام، تاریخ و زمان شروع امتحان را وارد کنید.","لږ تر لږه یو شاګرد د دې امتحان لپاره وټاکئ.":"حداقل یک شاگرد را برای این امتحان انتخاب کنید.","امتحان مو په بریالیتوب وسپاره. پایله به مدیر وګوري.":"امتحان شما با موفقیت ارسال شد. مدیر نتیجه را بررسی خواهد کرد.","د سرتیفیکټ د ثبت شمېره":"شماره ثبت سرتیفیکیت","آنلاین تصدیق":"تأیید آنلاین","Title":"عنوان","Subject":"مضمون","Duration (minutes)":"مدت (دقیقه)"});
const pageTranslations={
"د سرتیفیکټ تصدیق":{en:"Certificate Verification",fa:"تأیید سرتیفیکیت"},
"د سرتیفیکټ آنلاین تصدیق":{en:"Online Certificate Verification",fa:"تأیید آنلاین سرتیفیکیت"},
"هر څوک کولای شي د سرتیفیکټ د ثبت شمېره دلته ولیکي او د شاګرد نوم، د پلار نوم او د کورس معلومات په رسمي ډول تصدیق کړي. د اکاډمۍ حساب ته ننوتل اړین نه دي.":{en:"Anyone can enter a certificate registration number here to officially verify the student's name, father's name, and course. No academy account is required.",fa:"همه می‌توانند شماره ثبت سرتیفیکیت را اینجا وارد کرده و نام شاگرد، نام پدر و معلومات کورس را به‌گونه رسمی تأیید کنند. ورود به حساب آکادمی لازم نیست."},
"سرتیفیکټ تصدیق کړه":{en:"Verify Certificate",fa:"تأیید سرتیفیکیت"},
"ښه راغلاست!":{en:"Welcome!",fa:"خوش آمدید!"},
"د آنلاین امتحانونو او زده‌کوونکو د مدیریت مرکز":{en:"Online examination and student management center",fa:"مرکز مدیریت امتحان‌های آنلاین و شاگردان"},
"د ډیټابیس د فعالولو لپاره config.js او schema.sql تنظیم کړئ.":{en:"Configure config.js and schema.sql to connect the database.",fa:"برای فعال‌سازی دیتابیس، فایل‌های config.js و schema.sql را تنظیم کنید."},
"ننوتل":{en:"Sign in",fa:"ورود"},"پاسورډ":{en:"Password",fa:"رمز عبور"},
"د شاګردانو حسابونه":{en:"Student Accounts",fa:"حساب‌های شاگردان"},
"حسابونه یوازې مدیر له ډشبورډ څخه جوړوي.":{en:"Accounts can only be created by the administrator from the dashboard.",fa:"حساب‌ها فقط توسط مدیر از داشبورد ایجاد می‌شوند."},
"ډشبورډ":{en:"Dashboard",fa:"داشبورد"},"رول":{en:"Role",fa:"نقش"},
"امتحانونه":{en:"Exams",fa:"امتحان‌ها"},"پایلې":{en:"Results",fa:"نتایج"},
"نوی امتحان":{en:"New Exam",fa:"امتحان جدید"},"د Word پوښتنې واردول":{en:"Import Word Questions",fa:"وارد کردن پرسش‌های Word"},
"ژوندۍ کمرې":{en:"Live Cameras",fa:"کمره‌های زنده"},"شاګردان":{en:"Students",fa:"شاگردان"},
"شته امتحانونه":{en:"Available Exams",fa:"امتحان‌های موجود"},"تازه کول":{en:"Refresh",fa:"تازه‌سازی"},
"نوی شاګرد جوړول":{en:"Create New Student",fa:"ایجاد شاگرد جدید"},
"د شاګرد ID — دلته خپل ID ولیکئ":{en:"Student ID — enter the ID here",fa:"شناسه شاگرد — شناسه را اینجا وارد کنید"},
"د شاګرد ID، لکه 1001":{en:"Student ID, e.g. 1001",fa:"شناسه شاگرد، مانند 1001"},
"د شاګرد بشپړ نوم":{en:"Student Full Name",fa:"نام کامل شاگرد"},
"د پلار نوم":{en:"Father's Name",fa:"نام پدر"},"د شاګرد ایمیل":{en:"Student Email",fa:"ایمیل شاگرد"},
"موقتي پاسورډ (لږ تر لږه ۸ توري)":{en:"Temporary Password (at least 8 characters)",fa:"رمز عبور موقت (حداقل ۸ حرف)"},
"شاګرد جوړول":{en:"Create Student",fa:"ایجاد شاگرد"},
"د امتحان د پیل نېټه":{en:"Exam Start Date",fa:"تاریخ شروع امتحان"},
"د امتحان د پیل مشخص وخت":{en:"Exact Exam Start Time",fa:"زمان دقیق شروع امتحان"},
"کوم شاګردان دا امتحان ورکړي؟":{en:"Which students should take this exam?",fa:"کدام شاگردان این امتحان را بدهند؟"},
"د دې پوښتنې نمرې":{en:"Marks for this question",fa:"نمره این پرسش"},
"سم ځواب":{en:"Correct Answer",fa:"پاسخ درست"},"پوښتنه ورزیاتول":{en:"Add Question",fa:"افزودن پرسش"},
"د Word فایل (.docx) انتخاب کړئ (اختیاري)":{en:"Choose Word file (.docx) (optional)",fa:"فایل Word (.docx) را انتخاب کنید (اختیاری)"},
"یا د Word متن دلته کاپي او پیسټ کړئ":{en:"Or paste Word text here",fa:"یا متن Word را اینجا کاپی و درج کنید"},
"پوښتنې وګوره":{en:"Preview Questions",fa:"پیش‌نمایش پرسش‌ها"},
"ټولې پوښتنې واردول":{en:"Import All Questions",fa:"وارد کردن همه پرسش‌ها"},
"د شاګردانو لېست":{en:"Student List",fa:"فهرست شاگردان"},
"لېست تازه کول":{en:"Refresh List",fa:"تازه‌سازی فهرست"},
"د شاګردانو لېست لوستل کېږي...":{en:"Loading student list...",fa:"فهرست شاگردان در حال بارگذاری است..."},
"د امتحانونو ژوندۍ کمرې":{en:"Live Exam Cameras",fa:"کمره‌های زنده امتحان"},
"یوازې د روانو امتحانونو ژوندۍ ویډیوګانې. ویډیو نه ثبتېږي او نه ذخیره کېږي.":{en:"Live video from active exams only. Video is not recorded or stored.",fa:"فقط تصویر زنده امتحان‌های فعال. ویدیو ضبط یا ذخیره نمی‌شود."},
"کمره اختیاري ده. که اجازه ورکړئ، مدیر به ژوندۍ ویډیو وویني؛ که اجازه ورنه کړئ، امتحان به عادي روان وي. ویډیو نه ثبتېږي او نه ذخیره کېږي.":{en:"Camera access is optional. If allowed, the administrator can view the live video. The exam works normally without camera access. Video is not recorded or stored.",fa:"استفاده از کمره اختیاری است. در صورت اجازه، مدیر تصویر زنده را می‌بیند؛ بدون اجازه نیز امتحان عادی ادامه می‌یابد. ویدیو ضبط یا ذخیره نمی‌شود."},
"کمره فعاله کړه (اختیاري)":{en:"Enable Camera (optional)",fa:"فعال‌سازی کمره (اختیاری)"},
"امتحان ختمول":{en:"Finish Exam",fa:"پایان امتحان"},
"کمره به د امتحان تر پای پورې فعاله وي.":{en:"The camera will remain active until the exam ends.",fa:"کمره تا پایان امتحان فعال می‌ماند."},
"امتحان":{en:"Exam",fa:"امتحان"},"ثبتول":{en:"Save",fa:"ثبت"},
"پوښتنه ثبتول":{en:"Save Question",fa:"ثبت پرسش"},"Title":{en:"Title",fa:"عنوان"},
"Subject":{en:"Subject",fa:"مضمون"},"Duration (minutes)":{en:"Duration (minutes)",fa:"مدت (دقیقه)"},
"پوښتنه":{en:"Question",fa:"پرسش"},"الف":{en:"A",fa:"الف"},"ب":{en:"B",fa:"ب"},"ج":{en:"C",fa:"ج"},"د":{en:"D",fa:"د"}
};
const originalTextNodes=new WeakMap();
function translatePage(){
 const target=lang==="en"?"en":lang==="fa"?"fa":"ps";
 const walker=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);
 let node;
 while((node=walker.nextNode())){
  if(node.parentElement?.closest("script,style,option"))continue;
  if(!originalTextNodes.has(node))originalTextNodes.set(node,node.nodeValue);
  const original=originalTextNodes.get(node),key=original.trim(),entry=pageTranslations[key];
  node.nodeValue=entry?(target==="ps"?key:entry[target]):original;
 }
 const attrs=["placeholder","aria-label","title"];
 document.querySelectorAll("input,textarea,button,a,[title]").forEach(el=>{
  for(const attr of attrs){
   if(!el.hasAttribute(attr))continue;
   const store="data-original-"+attr;
   if(!el.hasAttribute(store))el.setAttribute(store,el.getAttribute(attr));
   const original=el.getAttribute(store),entry=pageTranslations[original.trim()];
   if(entry)el.setAttribute(attr,target==="ps"?original:entry[target]);
  }
  if(el.matches("input[type=button],input[type=submit]")){
   if(!el.dataset.originalValue)el.dataset.originalValue=el.value;
   const entry=pageTranslations[el.dataset.originalValue.trim()];
   if(entry)el.value=target==="ps"?el.dataset.originalValue:entry[target];
  }
 });
}
function say(s){$("message").textContent=s;$("message").classList.remove("hidden");}
Object.assign(uiText,{"سرتیفیکټونه":"Certificates"});Object.assign(uiDari,{"سرتیفیکټونه":"گواهی‌نامه‌ها"});
function translatePublicVerification(){
 const p=document.querySelector(".public-verify p"),h=document.getElementById("publicVerifyTitle"),a=document.querySelector('header a[href="verify.html"]'),inp=document.getElementById("publicVerifyNumber"),btn=document.querySelector("#publicVerifyForm button");
 const values={
 ps:{h:"د سرتیفیکټ آنلاین تصدیق",p:"هر څوک کولای شي د سرتیفیکټ د ثبت شمېره دلته ولیکي او د شاګرد نوم، د پلار نوم او د کورس معلومات په رسمي ډول تصدیق کړي. د اکاډمۍ حساب ته ننوتل اړین نه دي.",a:"د سرتیفیکټ تصدیق",ph:"Online Registration No. — SEA-2026-...",btn:"سرتیفیکټ تصدیق کړه"},
 en:{h:"Online Certificate Verification",p:"Anyone can enter a certificate registration number here to officially verify the student's name, father's name, and course. No academy account is required.",a:"Certificate Verification",ph:"Online Registration No. — SEA-2026-...",btn:"Verify Certificate"},
 fa:{h:"تأیید آنلاین سرتیفیکیت",p:"همه می‌توانند شماره ثبت سرتیفیکیت را اینجا وارد کرده و نام شاگرد، نام پدر و معلومات کورس را به‌گونه رسمی تأیید کنند. ورود به حساب آکادمی لازم نیست.",a:"تأیید سرتیفیکیت",ph:"شماره ثبت آنلاین — SEA-2026-...",btn:"تأیید سرتیفیکیت"}
 }[lang]||null;
 if(!values)return;
 if(h)h.textContent=values.h;if(p)p.textContent=values.p;if(a)a.textContent=values.a;
 if(inp){inp.placeholder=values.ph;inp.setAttribute("aria-label",values.ph);}
 if(btn)btn.textContent=values.btn;
}
function translate(){document.body.classList.toggle("en",lang==="en");document.documentElement.dir=lang==="en"?"ltr":"rtl";document.documentElement.lang=lang;translatePage();const m={welcome:"welcome",intro:"intro",login:"login",registerTitle:"register",dashTitle:"dashboard",examsTab:"exams",createTab:"create",resultsTab:"results",available:"available",myResults:"results",finish:"finish",logout:"logout"};Object.entries(m).forEach(([id,k])=>{if($(id))$(id).textContent=t(k)});}
$("lang").onchange=e=>{lang=e.target.value;translate();};
new MutationObserver(()=>{if(lang!=="ps")translatePage()}).observe(document.body,{subtree:true,childList:true});
function showTab(tab){["exams","create","import","results","certificates","students","live"].forEach(x=>{if($("pane-"+x))$("pane-"+x).classList.toggle("hidden",x!==tab);const b=document.querySelector('[data-tab="'+x+'"]');if(b)b.classList.toggle("active",x===tab)});}
document.querySelectorAll("[data-tab]").forEach(b=>b.onclick=()=>{showTab(b.dataset.tab);if(b.dataset.tab==="certificates")loadCertificates();});

let importedQuestions=[];
function parseImportedQuestions(raw){
 const digits="۰۱۲۳۴۵۶۷۸۹٠١٢٣٤٥٦٧٨٩";
 const normalized=String(raw||"").replace(/\r/g,"").replace(/[\u200B-\u200D\uFEFF]/g,"").replace(/[۰-۹٠-٩]/g,ch=>String(digits.indexOf(ch)%10));
 const lines=normalized.split("\n"),out=[];let q=null;
 const makeQuestion=()=>({question_text:"",options:["","","",""],correct_index:null,marks:1});
 const push=()=>{if(q&&(q.question_text||q.options.some(Boolean)))out.push(q);q=null;};
 for(const rawLine of lines){
  const line=rawLine.trim();if(!line)continue;
  const heading=line.match(/^(?:\d+\s*[.)،-]\s*)?(?:پوښتنه|سوال|Question|Q)\s*[:：.)،-]?\s*(.*)$/i);
  if(heading){push();q=makeQuestion();q.question_text=(heading[1]||"").trim();continue;}
  if(!q)q=makeQuestion();
  let m;
  m=line.match(/^(?:الف|ا|أ|A)\s*[.)،,:：-]\s*(.*)$/i);if(m){q.options[0]=m[1].trim();continue;}
  m=line.match(/^(?:ب|B)\s*[.)،,:：-]\s*(.*)$/i);if(m){q.options[1]=m[1].trim();continue;}
  m=line.match(/^(?:ج|C)\s*[.)،,:：-]\s*(.*)$/i);if(m){q.options[2]=m[1].trim();continue;}
  m=line.match(/^(?:د|D)\s*[.)،,:：-]\s*(.*)$/i);if(m){q.options[3]=m[1].trim();continue;}
  m=line.match(/(?:سم\s*ځواب|سم\s*جواب|صحیح\s*جواب|Correct(?:\s*Answer)?)\s*[:：-]\s*(الف|ا|أ|A|ب|B|ج|C|د|D|[1-4])/i);
  if(m){
   const v=m[1].toUpperCase();
   q.correct_index=({"الف":0,"ا":0,"أ":0,"A":0,"ب":1,"B":1,"ج":2,"C":2,"د":3,"D":3,"1":0,"2":1,"3":2,"4":3})[v]??null;
  }
  m=line.match(/(?:نمرې|نمره|نمرات|Marks?|Points?)\s*[:：-]\s*(\d+)/i);
  if(m){q.marks=Number(m[1]);continue;}
  if(!/^(?:سم\s*ځواب|سم\s*جواب|صحیح\s*جواب|Correct)/i.test(line)&&!q.options.some(Boolean)){
   q.question_text+=(q.question_text?"\n":"")+line;
  }
 }
 push();return out;
}
function previewImported(){
 const raw=$("bulkQuestions").value.trim();
 if(!raw)return say("لومړی پوښتنې او ځوابونه په خانه کې ولیکئ یا کاپي کړئ.");
 importedQuestions=parseImportedQuestions(raw);
 const errors=[];
 importedQuestions.forEach((q,i)=>{
  if(!q.question_text)errors.push((i+1)+": پوښتنه نشته");
  if(q.options.some(x=>!x))errors.push((i+1)+": څلور انتخابونه بشپړ نه دي");
  if(!Number.isInteger(q.correct_index)||q.correct_index<0||q.correct_index>3)errors.push((i+1)+": سم ځواب په الف، ب، ج یا د وټاکئ");
  if(!Number.isInteger(q.marks)||q.marks<1||q.marks>1000)errors.push((i+1)+": نمرې باید له ۱ تر ۱۰۰۰ وي");
 });
 const box=$("bulkPreview");box.innerHTML="";
 if(errors.length){const p=document.createElement("p");p.className="notice";p.textContent="د واردولو مخکې دا ستونزې اصلاح کړئ:\n"+errors.join("\n");box.append(p);$("bulkImport").disabled=true;return;}
 importedQuestions.forEach((q,i)=>{const d=document.createElement("div");d.className="item";const b=document.createElement("b");b.textContent=(i+1)+". "+q.question_text+" — "+q.marks+" نمرې";d.append(b);q.options.forEach((o,j)=>{const p=document.createElement("div");p.textContent=["الف","ب","ج","د"][j]+": "+o+(q.correct_index===j?" ✓":"");d.append(p)});box.append(d)});
 const p=document.createElement("p");p.className="notice";p.textContent="ټولې "+importedQuestions.length+" پوښتنې سمې وپېژندل شوې. اوس یې ټاکلي امتحان ته واردولی شئ.";box.prepend(p);$("bulkImport").disabled=false;
}
$("wordFile").onchange=async()=>{const file=$("wordFile").files?.[0];if(!file)return;if(!/\.docx$/i.test(file.name))return say("یوازې د Word .docx فایل منل کېږي.");if(!window.mammoth)return say("د Word لوستلو کتابتون پورته نه شو؛ متن کاپي او پیسټ کړئ.");try{const result=await window.mammoth.extractRawText({arrayBuffer:await file.arrayBuffer()});$("bulkQuestions").value=result.value||"";previewImported();say("د Word فایل ولوستل شو؛ پوښتنې وګورئ او بیا یې وارد کړئ.");}catch(e){say("Word فایل ونه لوستل شو: "+(e.message||String(e)));}};

$("previewBulk").onclick=previewImported;
$("bulkImport").onclick=async()=>{
 if(role!=="admin")return say("یوازې مدیر پوښتنې واردولی شي.");
 if(!importedQuestions.length)return previewImported();
 const exam_id=$("bulkExamChoice").value;if(!exam_id)return say("لومړی امتحان وټاکئ.");
 $("bulkImport").disabled=true;
 const rows=importedQuestions.map(q=>({exam_id,question_text:q.question_text,options:q.options,marks:q.marks}));
 const {data,error}=await db.from("questions").insert(rows).select("id");
 if(error){$("bulkImport").disabled=false;return say("پوښتنې ثبت نه شوې: "+error.message);}
 const answerRows=data.map((q,i)=>({question_id:q.id,correct_index:importedQuestions[i].correct_index}));
 const {error:answerError}=await db.from("question_answers").insert(answerRows);
 if(answerError){await db.from("questions").delete().in("id",data.map(q=>q.id));$("bulkImport").disabled=false;return say("سم ځوابونه ثبت نه شول؛ پوښتنې بېرته پاکې شوې: "+answerError.message);}
 const count=rows.length;importedQuestions=[];$("bulkQuestions").value="";$("bulkPreview").innerHTML="";$("bulkImport").disabled=true;
 say(count+" پوښتنې په بریالیتوب ټاکلي امتحان ته وارد شوې.");
};

async function init(){translate();const notice=$("configNotice");if(!cfg.SUPABASE_URL||!cfg.SUPABASE_ANON_KEY||cfg.SUPABASE_URL.includes("YOUR_")){if(notice)notice.textContent="config.js فایل نه لوستل کېږي یا Supabase URL/Publishable Key نشته. فایل او د Pages تازه کېدل وګورئ.";return;}if(!window.supabase||typeof window.supabase.createClient!=="function"){if(notice)notice.textContent="Supabase کتابتون نه دی پورته شوی. انټرنېټ یا CDN ستونزه ده؛ پاڼه په بل انټرنېټ بیا خلاصه کړئ.";return;}try{try{localStorage.removeItem("sb-mtsvrcflawjpzfxwmtaf-auth-token")}catch{}db=window.supabase.createClient(cfg.SUPABASE_URL,cfg.SUPABASE_ANON_KEY,{auth:{storage:window.sessionStorage,persistSession:true,autoRefreshToken:true,detectSessionInUrl:true}});if(notice)notice.classList.add("hidden");const {data:{session},error}=await db.auth.getSession();if(error)throw error;if(session)await enter(session.user);db.auth.onAuthStateChange((e,s)=>{if(s)enter(s.user);else leave()});}catch(err){if(notice){notice.textContent="د ډیټابیس د نښلولو خطا: "+(err.message||String(err));notice.classList.remove("hidden");}}}
$("login").onclick=async()=>{if(!db)return say("Supabase تنظیم نه دی.");const email=$("email").value.trim(),password=$("password").value;const {error}=await db.auth.signInWithPassword({email,password});$("password").value="";if(error)say(error.message);else $("email").value="";};
async function showFunctionError(error){let message=error?.message||"د سرور تېروتنه";try{const response=error?.context;if(response?.clone){const body=await response.clone().json();message=body.error||body.message||message;}}catch{}return message;}
$("createStudent").onclick=async()=>{if(!db||role!=="admin")return say("یوازې مدیر شاګرد جوړولی شي.");const student_code=$("studentCode").value.trim(),full_name=$("studentName").value.trim(),father_name=$("studentFatherName").value.trim(),email=$("studentEmail").value.trim(),password=$("studentPassword").value;if(!student_code||!full_name||!father_name||!email||password.length<8)return say("د شاګرد ID، نوم، د پلار نوم، ایمیل او لږ تر لږه ۸ توري پاسورډ ولیکئ.");const {data,error}=await db.functions.invoke("admin-create-student",{body:{student_code,full_name,father_name,email,password}});if(error)return say(await showFunctionError(error));if(data?.error)return say(data.error);$("studentCode").value="";$("studentName").value="";$("studentFatherName").value="";$("studentEmail").value="";$("studentPassword").value="";say("شاګرد جوړ شو.\nد شاګرد ID: "+(data.user_id||"")+"\nنوم: "+full_name+"\nایمیل: "+email);await loadStudents();};
$("logout").onclick=async()=>{if(!db)return;const {error}=await db.auth.signOut({scope:"local"});if(error)say("وتل ناکام شو: "+error.message);};
function leave(){if(interval)clearInterval(interval);stopCam();stopLiveMonitor();$("dashboard").classList.add("hidden");$("auth").classList.remove("hidden");$("email").value="";$("password").value="";$("email").setAttribute("autocomplete","off");$("password").setAttribute("autocomplete","new-password");user=null;current=null;answers={};submitting=false;}
async function enter(u){user=u;const {data:p,error:pe}=await db.from("profiles").select("full_name").eq("id",u.id).maybeSingle();const {data:r,error:re}=await db.from("user_roles").select("role").eq("user_id",u.id).maybeSingle();if(pe||re||!r?.role){say("د حساب اجازه ونه پېژندل شوه. له مدیر سره اړیکه ونیسئ.");await db.auth.signOut();return;}role=r.role; $("auth").classList.add("hidden"); $("dashboard").classList.remove("hidden"); $("identity").textContent=p?.full_name||u.email; $("role").textContent=t(role); $("createTab").classList.toggle("hidden",role!=="admin"); $("importTab").classList.toggle("hidden",role!=="admin"); $("studentsTab").classList.toggle("hidden",role!=="admin"); $("resultsTab").classList.toggle("hidden",role!=="admin"); $("liveTab").classList.toggle("hidden",role!=="admin");$("certTab").classList.toggle("hidden",role!=="admin"); $("importTab").classList.toggle("hidden",role!=="admin"); $("pane-results").classList.add("hidden"); $("stats").classList.toggle("hidden",role!=="admin"); showTab("exams"); document.querySelector(".tabs").classList.toggle("hidden",role!=="admin"); $("pane-create").classList.add("hidden"); $("pane-students").classList.add("hidden"); $("pane-results").classList.add("hidden");$("pane-certificates").classList.add("hidden"); await load(); if(role==="admin"){await loadStudents();await loadCertificates();startLiveMonitor();}else stopLiveMonitor();}
async function loadStudents(){const box=$("studentList");if(!box||role!=="admin")return;box.textContent="د شاګردانو لېست لوستل کېږي...";const {data:profiles,error}=await db.from("profiles").select("id,student_code,full_name,father_name,created_at").order("created_at",{ascending:false});if(error){box.textContent="د شاګردانو لېست ونه لوستل شو: "+error.message;return;}const {data:roles,error:roleError}=await db.from("user_roles").select("user_id,role");if(roleError){box.textContent="د رولونو لېست ونه لوستل شو: "+roleError.message;return;}studentsCache=(profiles||[]).filter(p=>(roles||[]).some(r=>r.user_id===p.id&&String(r.role).trim().toLowerCase()==="student"));$("studentCount").textContent=studentsCache.length;renderExamStudents();const {data:allAssignments,error:allAssignmentError}=await db.from("exam_assignments").select("student_id,exam_id");if(allAssignmentError){box.textContent="د امتحانونو ټاکنې ونه لوستل شوې: "+allAssignmentError.message;return;}const assignedByStudent=new Map();(allAssignments||[]).forEach(x=>{if(!assignedByStudent.has(x.student_id))assignedByStudent.set(x.student_id,new Set());assignedByStudent.get(x.student_id).add(x.exam_id)});const {data:studentAttempts,error:studentAttemptsError}=await db.from("attempts").select("student_id,exam_id,score,total,created_at");if(studentAttemptsError){box.textContent="د شاګردانو پایلې ونه لوستل شوې: "+studentAttemptsError.message;return;}const attemptsByStudent=new Map();(studentAttempts||[]).forEach(x=>{if(!attemptsByStudent.has(x.student_id))attemptsByStudent.set(x.student_id,[]);attemptsByStudent.get(x.student_id).push(x)});box.innerHTML="";if(!studentsCache.length){box.textContent="تر اوسه د شاګردانو حسابونه ونه موندل شول.";return;}studentsCache.forEach((s,i)=>{const d=document.createElement("div");d.className="item";const b=document.createElement("b");b.textContent=(i+1)+". "+(s.full_name||"بې نومه شاګرد");const small=document.createElement("div");small.className="muted";small.textContent="د شاګرد ID: "+(s.student_code||"—")+" | د پلار نوم: "+(s.father_name||"—");d.append(small,b);const assignedIds=[...(assignedByStudent.get(s.id)||[])],studentResults=attemptsByStudent.get(s.id)||[];const meta=document.createElement("div");meta.className="student-meta";[["د ثبت نېټه",s.created_at?new Date(s.created_at).toLocaleDateString():"—"],["ټاکل شوي امتحانونه",assignedIds.length],["ورکړل شوي امتحانونه",studentResults.length]].forEach(([label,value])=>{const tag=document.createElement("span");tag.textContent=label+": "+value;meta.append(tag)});const examNames=assignedIds.map(id=>exams.find(ex=>ex.id===id)?.title).filter(Boolean);if(examNames.length){const tag=document.createElement("span");tag.textContent="امتحانونه: "+examNames.join("، ");meta.append(tag)}d.append(meta);if(studentResults.length){const resultLine=document.createElement("div");resultLine.className="muted";resultLine.textContent="د پایلو لنډیز: "+studentResults.map(r=>{const ex=exams.find(x=>x.id===r.exam_id);return (ex?.title||"امتحان")+" — "+r.score+"/"+r.total}).join(" | ");d.append(resultLine)}const row=document.createElement("div");row.className="row";const edit=document.createElement("button");edit.textContent="نوم ایډیټ";edit.onclick=async()=>{const name=prompt("د شاګرد نوی بشپړ نوم:",s.full_name||"");if(name===null)return;if(!name.trim())return say("د شاګرد نوم تش نه شي پاتې کېدای.");const fatherName=prompt("د شاګرد د پلار نوم:",s.father_name||"");if(fatherName===null)return;const {data,error}=await db.functions.invoke("admin-update-student",{body:{student_id:s.id,full_name:name.trim(),father_name:fatherName.trim()}});if(error)return say(await showFunctionError(error));if(data?.error)return say(data.error);say("د شاګرد نوم او د پلار نوم تازه شول.");await loadStudents();};const del=document.createElement("button");del.className="red";del.textContent="شاګرد حذفول";del.onclick=async()=>{if(role!=="admin"||!confirm("ایا دا شاګرد او د هغه ټولې پایلې حذف شي؟ دا کار بېرته نه راګرځي."))return;del.disabled=true;const {data,error}=await db.functions.invoke("admin-delete-record",{body:{type:"student",id:s.id}});del.disabled=false;if(error)return say(await showFunctionError(error));if(data?.error)return say(data.error);say("شاګرد حذف شو.");await loadStudents();};row.append(edit,del);d.append(row);const assignmentPanel=document.createElement("div");assignmentPanel.className="item";const assignmentTitle=document.createElement("b");assignmentTitle.textContent="د دې شاګرد د امتحانونو اجازه";assignmentPanel.append(assignmentTitle);const selected=new Set(assignedByStudent.get(s.id)||[]);const checks=[];exams.forEach(ex=>{const lab=document.createElement("label");lab.style.display="flex";lab.style.alignItems="center";lab.style.gap="8px";const cb=document.createElement("input");cb.type="checkbox";cb.value=ex.id;cb.checked=selected.has(ex.id);cb.style.width="auto";cb.style.margin="4px";checks.push(cb);lab.append(cb,document.createTextNode(ex.title));assignmentPanel.append(lab)});const saveAssignments=document.createElement("button");saveAssignments.className="green";saveAssignments.textContent="د امتحانونو ټاکنه خوندي کول";saveAssignments.onclick=async()=>{saveAssignments.disabled=true;const wanted=new Set(checks.filter(c=>c.checked).map(c=>c.value));const add=[...wanted].filter(id=>!selected.has(id));const remove=[...selected].filter(id=>!wanted.has(id));if(remove.length){const {error}=await db.from("exam_assignments").delete().eq("student_id",s.id).in("exam_id",remove);if(error){saveAssignments.disabled=false;return say("د پخوانیو اجازو بدلول ناکام شول: "+error.message)}}if(add.length){const {error}=await db.from("exam_assignments").insert(add.map(exam_id=>({student_id:s.id,exam_id})));if(error){saveAssignments.disabled=false;return say("نوې اجازې ثبت نه شوې: "+error.message)}}saveAssignments.disabled=false;say("د "+(s.full_name||"شاګرد")+" د امتحانونو اجازه تازه شوه.");};assignmentPanel.append(saveAssignments);d.append(assignmentPanel);box.append(d)});}function renderExamStudents(selected=[]){const box=$("examStudentList");if(!box)return;box.innerHTML="";if(!studentsCache.length){box.textContent="لومړی شاګردان جوړ کړئ.";return;}studentsCache.forEach(s=>{const label=document.createElement("label");label.style.display="flex";label.style.alignItems="center";label.style.gap="8px";const cb=document.createElement("input");cb.type="checkbox";cb.value=s.id;cb.checked=selected.includes(s.id);cb.style.width="auto";cb.style.margin="4px";label.append(cb,document.createTextNode(s.full_name||s.id));box.append(label)});}function selectedExamStudents(){return [...$("examStudentList").querySelectorAll('input[type="checkbox"]:checked')].map(x=>x.value);}$("refreshStudents").onclick=loadStudents;
async function load(){const {data,error}=await db.from("exams").select("*").order("created_at",{ascending:false});if(error)return say(error.message);exams=data||[];let questionStats=new Map(),assignmentStats=new Map(),attemptStats=new Map();if(role==="admin"){const [qr,ar,tr]=await Promise.all([db.from("questions").select("exam_id,marks"),db.from("exam_assignments").select("exam_id,student_id"),db.from("attempts").select("exam_id,student_id,score,total")]);if(qr.error)return say("د امتحان پوښتنې ونه شمېرل شوې: "+qr.error.message);if(ar.error)return say("د امتحان شاګردان ونه شمېرل شول: "+ar.error.message);if(tr.error)return say("د امتحان پایلې ونه شمېرل شوې: "+tr.error.message);(qr.data||[]).forEach(q=>{const v=questionStats.get(q.exam_id)||{count:0,marks:0};v.count++;v.marks+=Number(q.marks)||0;questionStats.set(q.exam_id,v)});(ar.data||[]).forEach(x=>assignmentStats.set(x.exam_id,(assignmentStats.get(x.exam_id)||0)+1));(tr.data||[]).forEach(x=>attemptStats.set(x.exam_id,(attemptStats.get(x.exam_id)||0)+1));}$("examCount").textContent=exams.length;$("examList").innerHTML="";$("examChoice").innerHTML="";$("bulkExamChoice").innerHTML="";exams.forEach(e=>{const op=document.createElement("option");op.value=e.id;op.textContent=e.title;$("examChoice").append(op);const bulkOp=document.createElement("option");bulkOp.value=e.id;bulkOp.textContent=e.title;$("bulkExamChoice").append(bulkOp);const d=document.createElement("div");d.className="item";const h=document.createElement("b");h.textContent=e.title+" — "+(e.subject||"");d.append(h);if(role==="admin"){const qs=questionStats.get(e.id)||{count:0,marks:0},assigned=assignmentStats.get(e.id)||0,attempted=attemptStats.get(e.id)||0;const metrics=document.createElement("div");metrics.className="exam-metrics";[["د پوښتنو شمېر",qs.count],["د پوښتنو ټولې نمرې",qs.marks],["ټاکل شوي شاګردان",assigned],["امتحان ورکوونکي",attempted]].forEach(([label,value])=>{const m=document.createElement("div");m.className="exam-metric";const l=document.createElement("span");l.textContent=label;const v=document.createElement("b");v.textContent=value;m.append(l,v);metrics.append(m)});d.append(metrics);}if(role==="student"){const when=e.scheduled_at?new Date(e.scheduled_at):null;if(when){const info=document.createElement("div");info.className="muted";info.textContent="د پیل وخت: "+when.toLocaleString();d.append(info)}const b=document.createElement("button");b.textContent=t("start");const notYet=when&&Date.now()<when.getTime();b.disabled=!!notYet;b.title=notYet?"امتحان لا نه دی پیل شوی":"";b.onclick=()=>start(e);d.append(b)}else if(role==="admin"){const edit=document.createElement("button");edit.textContent="امتحان ایډیټ";edit.onclick=async()=>{const title=prompt("د امتحان نوم:",e.title);if(title===null)return;const subject=prompt("د مضمون نوم:",e.subject||"");if(subject===null)return;const duration=prompt("د امتحان موده په دقیقو:",String(e.duration_minutes||30));if(duration===null)return;const dt=e.scheduled_at?new Date(e.scheduled_at):new Date();const localDate=dt.getFullYear()+"-"+String(dt.getMonth()+1).padStart(2,"0")+"-"+String(dt.getDate()).padStart(2,"0");const date=prompt("د پیل نېټه (YYYY-MM-DD):",localDate);if(date===null)return;const time=prompt("د پیل وخت (HH:MM):",dt.toTimeString().slice(0,5));if(time===null)return;const {data:assigned,error:assignmentError}=await db.from("exam_assignments").select("student_id").eq("exam_id",e.id);if(assignmentError)return say("د امتحان شاګردان ونه لوستل شول: "+assignmentError.message);editingExamId=e.id;$("examName").value=title;$("subject").value=subject;$("duration").value=duration;$("examDate").value=date;$("examTime").value=time;renderExamStudents((assigned||[]).map(x=>x.student_id));$("makeExam").textContent="امتحان تازه کول";showTab("create");};const del=document.createElement("button");del.className="red";del.textContent="امتحان حذفول";del.onclick=async()=>{if(role!=="admin"||!confirm("ایا دا امتحان، پوښتنې او پایلې ټولې حذف شي؟ دا کار بېرته نه راګرځي."))return;del.disabled=true;const {data,error}=await db.functions.invoke("admin-delete-record",{body:{type:"exam",id:e.id}});del.disabled=false;if(error)return say(await showFunctionError(error));if(data?.error)return say(data.error);say("امتحان حذف شو.");await load();};d.append(edit,del)}$("examList").append(d)});if(!exams.length)$("examList").textContent=t("none");if(role==="admin")await results();}
$("refresh").onclick=load;
$("makeExam").onclick=async()=>{if(role!=="admin")return say("یوازې مدیر امتحان جوړولی شي.");const title=$("examName").value.trim(),date=$("examDate").value,time=$("examTime").value,studentIds=selectedExamStudents();if(!title||!date||!time)return say("د امتحان نوم، د پیل نېټه او وخت ولیکئ.");const duration=Number($("duration").value);if(!Number.isInteger(duration)||duration<1||duration>300)return say("د امتحان موده باید له ۱ تر ۳۰۰ دقیقو وي.");if(!studentIds.length)return say("لږ تر لږه یو شاګرد د دې امتحان لپاره وټاکئ.");const localStart=new Date(date+"T"+time);if(Number.isNaN(localStart.getTime()))return say("د امتحان نېټه یا وخت ناسم دی.");const scheduled_at=localStart.toISOString();if(new Date(scheduled_at).getTime()<Date.now()&&!editingExamId)return say("د امتحان د پیل وخت باید راتلونکی وخت وي.");const payload={title,subject:$("subject").value,duration_minutes:duration,scheduled_at};let examId=editingExamId;if(examId){const {error}=await db.from("exams").update(payload).eq("id",examId);if(error)return say("امتحان تازه نه شو: "+error.message);const {error:delError}=await db.from("exam_assignments").delete().eq("exam_id",examId);if(delError)return say("د پخوانیو شاګردانو ټاکنه بدله نه شوه: "+delError.message);}else{const {data,error}=await db.from("exams").insert({...payload,created_by:user.id}).select("id").single();if(error)return say("امتحان جوړ نه شو: "+error.message);examId=data.id;}const rows=studentIds.map(student_id=>({exam_id:examId,student_id}));const {error:assignError}=await db.from("exam_assignments").insert(rows);if(assignError)return say("امتحان ثبت شو، خو د شاګردانو ټاکنه ناکامه شوه: "+assignError.message);editingExamId=null;$("makeExam").textContent="ثبتول";$("examName").value="";$("subject").value="";$("examDate").value="";$("examTime").value="";renderExamStudents();say("امتحان او د شاګردانو ټاکنه په بریالیتوب ثبت شوه.");await load();};
$("addQuestion").onclick=async()=>{if(role!=="admin")return say("یوازې مدیر پوښتنه ثبتولی شي.");const opts=[0,1,2,3].map(i=>$("o"+i).value.trim()),question_text=$("qText").value.trim(),exam_id=$("examChoice").value,marks=Number($("qMarks").value);if(!exam_id||!question_text||opts.some(x=>!x))return say("امتحان، پوښتنه او ټول ځوابونه ولیکئ");if(!Number.isInteger(marks)||marks<1||marks>1000)return say("د پوښتنې نمرې باید له ۱ تر ۱۰۰۰ پورې بشپړې شمېرې وي.");const {data,error}=await db.from("questions").insert({exam_id,question_text,options:opts,marks}).select("id").single();if(error)return say(error.message);const {error:answerError}=await db.from("question_answers").insert({question_id:data.id,correct_index:+$("correct").value});if(answerError){await db.from("questions").delete().eq("id",data.id);return say("د سم ځواب ثبت ناکام شو: "+answerError.message);}say("پوښتنه او سم ځواب په خوندي ډول ثبت شول.");$("qText").value="";[0,1,2,3].forEach(i=>$("o"+i).value="");};
async function start(exam){
  if(role!=="student")return say("دا برخه یوازې د زده‌کوونکو لپاره ده.");
  if(exam.scheduled_at&&Date.now()<new Date(exam.scheduled_at).getTime())return say("دا امتحان لا نه دی پیل شوی. د ټاکلي وخت انتظار وکړئ.");
  const {data:sessionData,error:sessionError}=await db.functions.invoke("start-exam",{body:{exam_id:exam.id}});
  if(sessionError)return say(await showFunctionError(sessionError));
  if(sessionData?.error)return say(sessionData.error);
  if(!sessionData?.questions?.length)return say("پوښتنې نشته");
  current={...exam,questions:sessionData.questions,serverStartedAt:sessionData.started_at,durationMinutes:sessionData.duration_minutes,roomName:sessionData.room_name};
  const answerKey="sarwan_exam_answers_"+user.id+"_"+exam.id;
  try{answers=JSON.parse(localStorage.getItem(answerKey)||"{}");}catch{answers={};}
  submitting=false;$("taking").classList.remove("hidden");$("cam").srcObject=null;$("cam").classList.add("hidden");
  $("cameraNotice").textContent="کمره اختیاري ده. امتحان بې له کمرې پیل شوی؛ که غواړئ، د کمرې تڼۍ کېکاږئ.";
  $("enableCamera").classList.remove("hidden");$("enableCamera").disabled=false;
  $("questions").innerHTML="";
  sessionData.questions.forEach((q,i)=>{const d=document.createElement("div");d.className="item";const b=document.createElement("b");b.textContent=(i+1)+". "+q.question_text+" ("+(Number(q.marks)||1)+" نمرې)";d.append(b);q.options.forEach((o,j)=>{const l=document.createElement("label"),r=document.createElement("input");r.type="radio";r.name="q"+q.id;r.value=j;r.style.width="auto";r.checked=Number(answers[q.id])===j;r.onchange=()=>{answers[q.id]=j;try{localStorage.setItem(answerKey,JSON.stringify(answers));}catch{}};l.append(r,document.createTextNode(" "+o));d.append(l)});$("questions").append(d)});
  left=Math.max(0,Math.ceil((new Date(current.serverStartedAt).getTime()+(current.durationMinutes||30)*60000-Date.now())/1000));clock();if(interval)clearInterval(interval);interval=setInterval(()=>{left=Math.max(0,Math.ceil((new Date(current.serverStartedAt).getTime()+(current.durationMinutes||30)*60000-Date.now())/1000));clock();if(left<=0)finish()},1000);
}
async function enableCamera(){
  if(!current||role!=="student")return;
  const button=$("enableCamera");button.disabled=true;
  let localStream=null,room=null,cameraStep="د کمرې اجازه اخیستل";
  try{
    if(!navigator.mediaDevices?.getUserMedia)throw new Error("دا براوزر د کمرې اجازه نه شي ورکولای.");
    cameraStep="د موبایل کمرې ته لاسرسی";
    localStream=await navigator.mediaDevices.getUserMedia({video:true,audio:false});
    stream=localStream;
    cameraStep="د LiveKit خدمت پورته کول";
    if(!window.LivekitClient)throw new Error("د ژوندۍ کمرې خدمت نه دی پورته شوی.");
    cameraStep="له سرور څخه د کمرې اجازه اخیستل";
    if(!current.roomName)throw new Error("د امتحان د کمرې Room ID نشته؛ امتحان بیا پیل کړئ.");
    const {data,error}=await db.functions.invoke("livekit-token",{body:{roomName:current.roomName}});
    if(error){
      let serverMessage="";
      try{
        const response=error.context;
        if(response&&typeof response.json==="function"){
          const payload=await response.clone().json();
          serverMessage=payload?.error||payload?.message||"";
        }
      }catch{}
      throw new Error(serverMessage||error.message||"د سرور ځواب ترلاسه نه شو؛ بیا هڅه وکړئ.");
    }
    if(data?.error||!data?.token||!data?.serverUrl)throw new Error(data?.error||"د کمرې د نښلولو اجازه ترلاسه نه شوه.");
    room=new LivekitClient.Room({adaptiveStream:true,dynacast:true});
    studentLiveRoom=room;
    room.on(LivekitClient.RoomEvent.Reconnecting,()=>{$("cameraNotice").textContent="د کمرې اړیکه کمزورې شوې؛ بېرته نښلېږي...";});
    room.on(LivekitClient.RoomEvent.Reconnected,()=>{$("cameraNotice").textContent="کمره بېرته فعاله شوه؛ مدیر کولای شي ژوندۍ ویډیو وویني.";});
    room.on(LivekitClient.RoomEvent.Disconnected,()=>{
      if(studentLiveRoom!==room||submitting||!current)return;
      studentLiveRoom=null;
      if(stream){stream.getTracks().forEach(track=>track.stop());stream=null;}
      $("cam").srcObject=null;$("cam").classList.add("hidden");
      button.classList.remove("hidden");button.disabled=false;
      $("cameraNotice").textContent="د کمرې اړیکه پرې شوه. د بیا نښلولو لپاره د کمرې تڼۍ کېکاږئ.";
    });
    cameraStep="له ژوندۍ کمرې سرور سره نښلېدل";
    await room.connect(data.serverUrl,data.token);
    cameraStep="د کمرې ویډیو خپرول";
    await room.localParticipant.publishTrack(localStream.getVideoTracks()[0],{source:LivekitClient.Track.Source.Camera,name:"exam-camera"});
    $("cam").srcObject=localStream;$("cam").classList.remove("hidden");
    $("cameraNotice").textContent="کمره فعاله ده؛ مدیر کولای شي ژوندۍ ویډیو وویني.";
    button.classList.add("hidden");
  }catch(e){
    if(studentLiveRoom===room)studentLiveRoom=null;
    if(room){try{await room.disconnect()}catch{}}
    if(localStream)localStream.getTracks().forEach(track=>track.stop());
    if(stream===localStream)stream=null;
    button.disabled=false;
    const detail=[e?.name,e?.message].filter(Boolean).join(": ")||String(e)||"نامعلومه خطا";
    $("cameraNotice").textContent="کمره فعاله نه شوه ("+cameraStep+"): "+detail+"؛ امتحان مو بې له کمرې روان دی.";
  }
}$("enableCamera").onclick=enableCamera;
function clock(){$("clock").textContent=Math.floor(left/60)+":"+String(left%60).padStart(2,"0")}
function stopCam(){if(studentLiveRoom){try{studentLiveRoom.disconnect()}catch{}studentLiveRoom=null}if(stream){stream.getTracks().forEach(x=>x.stop());stream=null}$("cam").classList.add("hidden")}
if($("camOff"))$("camOff").onclick=stopCam;$("finish").onclick=finish;
async function finish(){if(!current||submitting)return;submitting=true;$("finish").disabled=true;if(interval)clearInterval(interval);stopCam();const exam_id=current.id;const {data,error}=await db.functions.invoke("submit-exam",{body:{exam_id,answers}});$("finish").disabled=false;submitting=false;if(error){say(await showFunctionError(error));return;}if(data?.error){say(data.error);return;}try{localStorage.removeItem("sarwan_exam_answers_"+user.id+"_"+exam_id);}catch{}$("taking").classList.add("hidden");current=null;say(data.certificate_no?"مبارک! ستاسو د ۷۵٪ څخه لوړو نمرو له امله سرتیفیکټ صادر شو. د ثبت شمېره: "+data.certificate_no:"امتحان مو په بریالیتوب وسپاره. پایله به مدیر وګوري."+(data.certificate_error?" د سرتیفیکټ د ثبت ستونزه: "+data.certificate_error:""));if(data.certificate_no){const a=document.createElement("a");a.href="verify.html?number="+encodeURIComponent(data.certificate_no);a.target="_blank";a.rel="noopener";a.textContent="د سرتیفیکټ آنلاین تصدیق وګورئ";a.style.cssText="display:inline-block;margin:12px 0;padding:12px 16px;background:#166534;color:white;border-radius:10px;text-decoration:none;font-weight:bold";$("message").append(document.createElement("br"),a);}}
async function startLiveMonitor(){if(role!=="admin")return;if(liveMonitorTimer)clearInterval(liveMonitorTimer);await loadLiveSessions();liveMonitorTimer=setInterval(loadLiveSessions,5000);}
function stopLiveMonitor(){if(liveMonitorTimer){clearInterval(liveMonitorTimer);liveMonitorTimer=null;}liveReconnectTimers.forEach(timer=>clearTimeout(timer));liveReconnectTimers.clear();const items=[...liveRooms.values()];liveRooms.clear();items.forEach(x=>{try{x.room?.disconnect()}catch{};x.card?.remove()});liveConnecting.clear();}
async function loadLiveSessions(){
  if(role!=="admin"||liveLoading)return;liveLoading=true;
  try{
    const {data,error}=await db.functions.invoke("admin-live-sessions",{body:{}});
    if(error||data?.error){$("liveStatus").textContent=data?.error||await showFunctionError(error);return;}
    const sessions=data?.sessions||[];$("liveCount").textContent=sessions.length;
    const activeIds=new Set(sessions.map(s=>s.id));
    for(const [id,item] of liveRooms){if(!activeIds.has(id)){try{item.room?.disconnect()}catch{}item.card.remove();liveRooms.delete(id);}}
    if(!sessions.length){$("liveStatus").textContent="اوس مهال هېڅ فعال امتحان نشته.";return;}
    $("liveStatus").textContent="فعال امتحانونه: "+sessions.length+" — هره کمره جلا ښودل کېږي.";
    for(const s of sessions){if(!liveRooms.has(s.id)&&!liveConnecting.has(s.id))connectAdminCamera(s);}
  }catch(e){$("liveStatus").textContent="د کمرې لېست خطا: "+(e?.message||String(e));}
  finally{liveLoading=false;}
}
async function connectAdminCamera(s){
  liveConnecting.add(s.id);
  const card=document.createElement("div");card.className="camera-card";
  const title=document.createElement("b");title.textContent=(s.student_name||"شاګرد")+" — "+(s.student_code||"بې ID");
  const exam=document.createElement("div");exam.className="muted";exam.textContent=s.exam_title||"امتحان";
  const videoBox=document.createElement("div");const status=document.createElement("div");status.className="camera-status";status.textContent="کمرې سره نښلېږي...";
  card.append(title,exam,videoBox,status);$("liveGrid").append(card);
  const item={room:null,card,status,videoBox};liveRooms.set(s.id,item);
  try{
    if(!window.LivekitClient)throw new Error("LiveKit SDK نه دی پورته شوی.");
    const {data,error}=await db.functions.invoke("livekit-token",{body:{roomName:s.room_name}});
    if(error||data?.error||!data?.token||!data?.serverUrl)throw new Error(data?.error||await showFunctionError(error)||"د کمرې اجازه ترلاسه نه شوه.");
    const room=new LivekitClient.Room({adaptiveStream:true,dynacast:true});item.room=room;
    room.on(LivekitClient.RoomEvent.TrackSubscribed,(track)=>{if(track.kind===LivekitClient.Track.Kind.Video){videoBox.innerHTML="";const video=track.attach();video.autoplay=true;video.playsInline=true;video.muted=true;video.style.width="100%";video.style.aspectRatio="16/9";videoBox.append(video);status.textContent="ژوندۍ کمره فعاله ده";status.classList.add("camera-live");}});
    room.on(LivekitClient.RoomEvent.TrackUnsubscribed,track=>{try{track.detach()}catch{};status.textContent="کمره لنډمهاله پرې شوه.";});
    room.on(LivekitClient.RoomEvent.Reconnecting,()=>{status.textContent="د کمرې اړیکه بیا ټینګېږي...";status.classList.remove("camera-live");});
    room.on(LivekitClient.RoomEvent.Reconnected,()=>{status.textContent="کمره بېرته فعاله شوه";status.classList.add("camera-live");});
    room.on(LivekitClient.RoomEvent.Disconnected,()=>{
      status.textContent="اړیکه پرې شوه؛ سیستم د بیا نښلولو هڅه کوي.";
      status.classList.remove("camera-live");
      if(liveRooms.get(s.id)===item){
        liveRooms.delete(s.id);card.remove();
        const oldTimer=liveReconnectTimers.get(s.id);if(oldTimer)clearTimeout(oldTimer);
        const timer=setTimeout(()=>{liveReconnectTimers.delete(s.id);if(role==="admin"&&liveMonitorTimer&&!liveRooms.has(s.id)&&!liveConnecting.has(s.id))loadLiveSessions();},3000);
        liveReconnectTimers.set(s.id,timer);
      }
    });
    await room.connect(data.serverUrl,data.token);
    status.textContent="وصل شو؛ د زده‌کوونکي د کمرې انتظار...";
  }catch(e){
    status.textContent="کمره ونه نښلېده: "+(e?.message||String(e));
    if(liveRooms.get(s.id)===item){liveRooms.delete(s.id);card.remove();}
    const oldTimer=liveReconnectTimers.get(s.id);if(oldTimer)clearTimeout(oldTimer);
    const timer=setTimeout(()=>{liveReconnectTimers.delete(s.id);if(role==="admin"&&liveMonitorTimer&&!liveRooms.has(s.id)&&!liveConnecting.has(s.id))loadLiveSessions();},5000);
    liveReconnectTimers.set(s.id,timer);
  }
  finally{liveConnecting.delete(s.id);}
}
$("refreshLive").onclick=loadLiveSessions;
async function results(){
 if(role!=="admin"){$("results").innerHTML="";return;}
 const {data,error}=await db.from("attempts").select("id,score,total,created_at,student_id,exam_id,exams(title)").order("created_at",{ascending:false});
 if(error)return say(error.message);
 const {data:profiles,error:profileError}=await db.from("profiles").select("id,full_name,father_name");
 if(profileError)return say("د شاګردانو نومونه ونه لوستل شول: "+profileError.message);
 const names=new Map((profiles||[]).map(p=>[p.id,p]));
 const {data:issued,error:certError}=await db.from("certificates").select("attempt_id,registration_no,revoked");
 if(certError)return say("د سرتیفیکټونو لېست ونه لوستل شو: "+certError.message);
 const certByAttempt=new Map((issued||[]).map(x=>[x.attempt_id,x]));
 const rows=data||[];$("resultCount").textContent=rows.length;$("results").innerHTML="";
 const grouped=new Map();rows.forEach(x=>{if(!grouped.has(x.exam_id))grouped.set(x.exam_id,[]);grouped.get(x.exam_id).push(x)});
 exams.forEach(ex=>{
  const items=grouped.get(ex.id)||[];const section=document.createElement("div");section.className="item";
  const heading=document.createElement("b");heading.textContent=ex.title+" — "+items.length+" پایلې";section.append(heading);
  const exportBtn=document.createElement("button");exportBtn.className="green";exportBtn.textContent="Excel فایل ښکته کول";
  exportBtn.onclick=()=>{if(!window.XLSX)return say("د Excel کتابتون پورته نه شو؛ انټرنېټ وګورئ.");const sheetRows=items.map((x,i)=>({"شمېره":i+1,"د شاګرد نوم":names.get(x.student_id)?.full_name||"نامعلوم شاګرد","د پلار نوم":names.get(x.student_id)?.father_name||"","امتحان":ex.title,"نمرې":x.score,"ټولې نمرې":x.total,"سلنه":x.total?Math.round(Number(x.score)/Number(x.total)*10000)/100:0,"د سپارلو وخت":x.created_at?new Date(x.created_at).toLocaleString():""}));const ws=XLSX.utils.json_to_sheet(sheetRows.length?sheetRows:[{"شمېره":"","د شاګرد نوم":"","د پلار نوم":"","امتحان":ex.title,"نمرې":"","ټولې نمرې":"","سلنه":"","د سپارلو وخت":""}]);const wb=XLSX.utils.book_new();XLSX.utils.book_append_sheet(wb,ws,"پایلې");const safe=ex.title.replace(/[\\/:*?"<>|]/g,"-").trim().slice(0,80)||"Exam";XLSX.writeFile(wb,safe+".xlsx");};
  section.append(exportBtn);
  items.forEach(x=>{
   const profile=names.get(x.student_id)||{};const pct=x.total?Number(x.score)/Number(x.total)*100:0;
   const row=document.createElement("div");row.className="item";
   const line=document.createElement("div");line.className="muted";line.textContent=(profile.full_name||"نامعلوم شاګرد")+" — "+(profile.father_name||"—")+" — "+x.score+"/"+x.total+" ("+pct.toFixed(2)+"%)";row.append(line);
   if(pct>75){
    const existing=certByAttempt.get(x.id);
    if(existing&&!existing.revoked){const link=document.createElement("a");link.href="certificate.html?number="+encodeURIComponent(existing.registration_no);link.textContent="سرتیفیکټ وګورئ / چاپ کړئ";link.style.cssText="display:inline-block;margin:8px 6px;padding:10px 14px;border-radius:9px;background:#12365e;color:white;text-decoration:none;font-weight:bold";row.append(link);}
    else{
     const issue=document.createElement("button");issue.className="green";issue.textContent="سرتیفیکټ صادرول";issue.onclick=async()=>{
      if(role!=="admin"||!user)return say("یوازې مدیر سرتیفیکټ صادرولی شي.");
      if(!profile.full_name||!profile.father_name)return say("د شاګرد نوم یا د پلار نوم په پروفایل کې نشته؛ لومړی یې بشپړ کړئ.");
      issue.disabled=true;issue.textContent="ثبتېږي...";
      const registration_no="SEA-"+new Date().getFullYear()+"-"+crypto.randomUUID().replace(/-/g,"").slice(0,14).toUpperCase();
      const payload={registration_no,student_id:x.student_id,exam_id:x.exam_id,attempt_id:x.id,student_name:profile.full_name,father_name:profile.father_name,course_name:ex.subject||ex.title,score:x.score,total:x.total,percentage:Number(pct.toFixed(2)),revoked:false};
      const {data:created,error:createError}=await db.from("certificates").insert(payload).select("registration_no").single();
      if(createError){issue.disabled=false;issue.textContent="سرتیفیکټ صادرول";return say("سرتیفیکټ ثبت نه شو: "+createError.message);}
      say("سرتیفیکټ په بریالیتوب صادر شو. د ثبت شمېره: "+created.registration_no);
      await results();
     };
     row.append(issue);
    }
   }else{const note=document.createElement("span");note.className="muted";note.textContent=" — د سرتیفیکټ لپاره لږ تر لږه ۷۵٪ نه، له ۷۵٪ څخه پورته نمرې اړینې دي.";row.append(note);}
   section.append(row);
  });
  $("results").append(section);
 });
}

async function loadCertificates(){
 if(role!=="admin"||!db)return;
 const box=$("certificateList");if(!box)return;
 box.textContent="د سرتیفیکټونو لېست لوستل کېږي...";
 const {data,error}=await db.from("certificates").select("id,registration_no,student_name,father_name,course_name,score,total,percentage,issued_at,revoked").order("issued_at",{ascending:false});
 if(error){box.textContent="د سرتیفیکټونو لېست ونه لوستل شو: "+error.message;return;}
 box.innerHTML="";
 if(!data?.length){box.textContent="تر اوسه هېڅ سرتیفیکټ نه دی صادر شوی.";return;}
 data.forEach(c=>{
  const card=document.createElement("article");card.className="item";
  const title=document.createElement("h3");title.textContent=c.student_name||"بې نومه شاګرد";card.append(title);
  const details=document.createElement("div");details.className="muted";
  details.textContent="د پلار نوم: "+(c.father_name||"—")+" | کورس: "+(c.course_name||"—")+" | نمرې: "+c.score+"/"+c.total+" ("+Number(c.percentage||0).toFixed(2)+"%)";
  card.append(details);
  const reg=document.createElement("div");reg.style.cssText="direction:ltr;text-align:center;font-weight:700;color:#4338ca;margin:10px 0";reg.textContent="Registration No: "+c.registration_no;card.append(reg);
  const date=document.createElement("div");date.className="muted";date.textContent="د صادرېدو نېټه: "+(c.issued_at?new Date(c.issued_at).toLocaleString():"—");card.append(date);
  const status=document.createElement("b");status.textContent=c.revoked?"لغوه شوی":"معتبر";status.style.color=c.revoked?"#be123c":"#059669";card.append(status);
  const actions=document.createElement("div");actions.className="row";
  if(!c.revoked){const print=document.createElement("a");print.href="certificate.html?number="+encodeURIComponent(c.registration_no);print.target="_blank";print.rel="noopener";print.textContent="سرتیفیکټ وګورئ / چاپ کړئ";print.style.cssText="display:inline-block;padding:10px 14px;border-radius:10px;background:linear-gradient(110deg,#1d4ed8,#7c3aed);color:white;text-decoration:none;font-weight:bold;margin:6px";actions.append(print);}
  const verify=document.createElement("a");verify.href="verify.html?number="+encodeURIComponent(c.registration_no);verify.target="_blank";verify.rel="noopener";verify.textContent="عامه تصدیق پاڼه";verify.style.cssText="display:inline-block;padding:10px 14px;border-radius:10px;background:linear-gradient(110deg,#059669,#0d9488);color:white;text-decoration:none;font-weight:bold;margin:6px";actions.append(verify);
  card.append(actions);box.append(card);
 });
}
$("refreshCertificates").onclick=loadCertificates;

init();
})();