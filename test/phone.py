# Drives the app on the virtual phone by the words on the screen.
import subprocess,sys,time,re,xml.etree.ElementTree as E
def adb(*a,b=False):
    r=subprocess.run(['adb',*a],capture_output=True);return r.stdout if b else r.stdout.decode(errors='replace')
def nodes():
    for _ in range(4):
        adb('shell','uiautomator','dump','/sdcard/u.xml');x=adb('exec-out','cat','/sdcard/u.xml')
        try:return list(E.fromstring(x).iter('node'))
        except Exception:time.sleep(2)
    return []
def find(t,nth=0):
    for n in nodes():
        for k in('text','content-desc'):
            if re.fullmatch(t,n.get(k,''),re.I):
                a=list(map(int,re.findall(r'\d+',n.get('bounds'))));
                if a[3]>a[1] and nth:nth-=1;break
                if a[3]>a[1]:return (a[0]+a[2])//2,(a[1]+a[3])//2
def tap(t,wait=2,scrolls=0,nth=0):
    for i in range(scrolls+1):
        p=find(t,nth)
        if p and p[1]<(2150 if scrolls else 2330):adb('shell','input','tap',*map(str,p));time.sleep(wait);print('tapped',t,p,flush=True);return True
        if i<scrolls:adb('shell','input','swipe','540','1500','540','800','400');time.sleep(1.5)
    print('NOT FOUND',t,[n.get('text') or n.get('content-desc') for n in nodes() if n.get('text') or n.get('content-desc')][:9],flush=True);return False
def shot(n):open(f'shots/{n}.png','wb').write(adb('exec-out','screencap','-p',b=True))
def notes():
    x=''.join(b for b in re.split(r'(?=NotificationRecord\()',adb('shell','dumpsys','notification','--noredact')) if 'pkg=io.github.gcasaf' in b[:200]);return re.findall(r'android\.(?:title|bigText)=\w+ \((.*?)\)\n',x)
    x=adb('shell','dumpsys','notification','--noredact');return re.findall(r'android\.(?:title|text|bigText)=\w+ \((.*?)\)\n',x[:x.find('Snoozed')] if 'Snoozed' in x else x)
def alarm():return [l.strip() for l in adb('shell','dumpsys','alarm').split('\n') if 'foodgym' in l][:6]
A='io.github.gcasaf.foodgym'
def front():return ' '.join(l.strip() for l in adb('shell','dumpsys','activity','activities').split('\n') if 'ResumedActivity' in l)[:160]
def start(w=8):
    for i in range(3):
        print('start:',adb('shell','am','start','-W','-n',A+'/.MainActivity').strip().replace('\n',' | '),flush=True);time.sleep(w)
        for _ in range(15):
            if find('Settings'):break
            time.sleep(3)
        print('in front:',front(),flush=True)
        if A in front():return
    print(adb('logcat','-b','crash','-d')[-3000:],adb('logcat','-d','-t','4000','ActivityManager:V','ActivityTaskManager:V','WindowManager:I','*:S')[-3000:],flush=True)
step=sys.argv[1]
def typed(t):adb('shell','input','text',t.replace(' ','%s'));time.sleep(1.5)
def health():
    tap('Get started',6)
    print('health screen',[n.get('text') for n in nodes() if n.get('text')][:14]);shot('5-health-ask')
    if not tap('Allow all',2):
        for x in('Steps','Weight','Exercise'):tap(x,1)
    tap('Allow',6,2);print('after allow',[n.get('text') for n in nodes() if n.get('text')][:8]);shot('5b-health')
    if find('Allow'):tap('Allow',5)
if step=='first':
    adb('shell','pm','grant',A,'android.permission.health.WRITE_STEPS');adb('shell','pm','grant',A,'android.permission.health.WRITE_WEIGHT');adb('shell','pm','grant',A,'android.permission.health.WRITE_EXERCISE')
    print('seed',adb('shell','am','start','-n',A+'/.Seed').strip());time.sleep(6);print(adb('logcat','-d','-s','foodgym-seed')[-600:])
    U='content://com.android.calendar/';q="'?caller_is_syncadapter=true&account_name=t&account_type=LOCAL'"
    print(adb('shell',f"content insert --uri {U}calendars{q} --bind account_name:s:t --bind account_type:s:LOCAL --bind name:s:Work --bind calendar_displayName:s:Work --bind calendar_access_level:i:700 --bind ownerAccount:s:t --bind visible:i:1 --bind sync_events:i:1 --bind calendar_color:i:255"))
    now=int(adb('shell','date','+%s'));day=now-now%86400
    print(adb('shell',f"content insert --uri {U}events --bind calendar_id:i:1 --bind title:s:'Team call' --bind dtstart:l:{(day+22*3600)*1000} --bind dtend:l:{(day+22*3600+1800)*1000} --bind eventTimezone:s:UTC"),adb('shell',f'content query --uri {U}events --projection _id:title:calendar_id').strip())
    start(20);shot('1-day');tap('Week');shot('2-week');tap('Food');shot('3-shop');tap('Gym');shot('4-gym')
    tap('Today');tap('Settings',3);print('state',find('Connect'));tap('Connect',4,3);tap('Allow|While using the app',4);tap('Connect',6,3);health();time.sleep(4);shot('6-connected')
    print('health in log',adb('logcat','-d','-s','foodgym:V')[-800:]);tap('Add the widget',5,4);shot('7-widget-ask');tap('Add to home screen|Add automatically|Add',5);tap('Turn on',4,4);tap('Allow',4);shot('8-reminders');tap('Send a test',3,3);print('notes',notes())
    tap('Today',4);tap('Gym',4);adb('shell','input','tap','782','419');time.sleep(5);shot('9b-progress');print('progress',[n.get('text') for n in nodes() if n.get('text')][:40]);tap('Today',4);shot('9-today');print('today rows',[n.get('text') for n in nodes() if n.get('text')][:40]);tap('Add something',3);typed('Dentist tomorrow 10:00');shot('10-add');tap('Save',3);tap('Week',3);print('event in week',find('.*Dentist.*'));tap('Food');tap('Recipes',3);tap('.*Turkey chilli with rice.*',3,6);tap('Start cooking, step by step',3);tap('Voice off',3);tap('Start',3);shot('11-cook');adb('shell','input','keyevent','BACK');time.sleep(2)
    adb('shell','input','keyevent','HOME');time.sleep(4);shot('12-home');adb('shell','cmd','uimode','night','yes');time.sleep(5);shot('13-home-dark');start(6);shot('14-dark');adb('shell','cmd','uimode','night','no')
    print('widget says',[n.get('text') for n in nodes()][:0]);print('alarm',alarm())
if step=='fold':
    for name,size,dens in(('cover','1248x1972','450'),('open','2448x1848','400')):
        adb('shell','wm','size',size);adb('shell','wm','density',dens);time.sleep(6);start(8)
        for t in('day','week','shop','gym'):adb('shell','am','start','-n',A+'/.MainActivity','--es','tab',t);time.sleep(4);shot(f'f-{name}-{t}')
        adb('shell','am','start','-n',A+'/.MainActivity','--es','tab','add');time.sleep(4);typed('Call mum friday');shot(f'f-{name}-add');adb('shell','input','keyevent','BACK');time.sleep(1);adb('shell','input','keyevent','BACK');time.sleep(1)
    adb('shell','wm','size','reset');adb('shell','wm','density','reset')
if step=='ring':
    adb('root');time.sleep(5);adb('wait-for-device');adb('shell','settings','put','global','auto_time','0');adb('shell','setprop','persist.sys.timezone','Europe/Tallinn')
    start(6);adb('shell','input','keyevent','HOME');adb('shell','date','011509582027.00');adb('shell','am','broadcast','-a','android.intent.action.TIME_SET');time.sleep(3);print('date',adb('shell','date').strip(),'alarm',alarm())
    adb('shell','am','kill',A);print('process',adb('shell','pidof',A).strip() or 'not running')
    for i in range(24):
        time.sleep(20);n=notes()
        if any('morning' in x.lower() for x in n):break
    print('after',adb('shell','date').strip(),notes());adb('shell','cmd','statusbar','expand-notifications');time.sleep(3);shot('16-reminder');tap('This morning',12);shot('17-opened');print('opened on:',[n.get('text') for n in nodes() if re.match('Today',n.get('text',''))])
if step=='boot':
    adb('reboot');time.sleep(15);adb('wait-for-device','shell','while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done');time.sleep(40);print('after restart',adb('shell','date').strip(),'alarm',alarm())
if step=='update':
    print(adb('install','-r','new.apk').strip(),adb('shell','dumpsys','package',A).split('versionName=')[1][:8]);time.sleep(5);print('alarm',alarm());start(12);tap('Settings');shot('15-updated')
