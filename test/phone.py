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
def find(t):
    for n in nodes():
        for k in('text','content-desc'):
            if re.fullmatch(t,n.get(k,''),re.I):
                a=list(map(int,re.findall(r'\d+',n.get('bounds'))));
                if a[3]>a[1]:return (a[0]+a[2])//2,(a[1]+a[3])//2
def tap(t,wait=2,scrolls=0):
    for i in range(scrolls+1):
        p=find(t)
        if p and p[1]<2230:adb('shell','input','tap',*map(str,p));time.sleep(wait);print('tapped',t,p,flush=True);return True
        if i<scrolls:adb('shell','input','swipe','540','1500','540','800','400');time.sleep(1.5)
    print('NOT FOUND',t,[n.get('text') or n.get('content-desc') for n in nodes()][:60],flush=True);return False
def shot(n):open(f'shots/{n}.png','wb').write(adb('exec-out','screencap','-p',b=True))
def notes():
    x=adb('shell','dumpsys','notification','--noredact');return re.findall(r'android\.(?:title|text|bigText)=\w+ \((.*?)\)\n',x[:x.find('Snoozed')] if 'Snoozed' in x else x)
def alarm():return [l.strip() for l in adb('shell','dumpsys','alarm').split('\n') if 'foodgym' in l][:6]
A='io.github.gcasaf.foodgym'
def start(w=8):adb('shell','am','start','-W','-n',A+'/.MainActivity');time.sleep(w)
step=sys.argv[1]
if step=='first':
    start(25);shot('1-day');tap('Settings');tap('Turn on',4);shot('2-ask');tap('Allow',4);shot('3-on');tap('Send a test',3,3);print('notes',notes());adb('shell','cmd','statusbar','expand-notifications');time.sleep(3);shot('4-shade');tap('Reminders work',4);shot('5-after-tap')
    print('alarm',alarm());tap('Recipes');tap('Tortilla de patatas.*|.*Tortilla.*',3,4);tap('Start cooking, step by step',3);tap('Voice off',4);shot('6-cook');tap('Start',3);shot('7-step');adb('shell','input','keyevent','BACK');time.sleep(2);shot('8-back')
if step=='ring':
    adb('root');time.sleep(5);adb('wait-for-device');adb('shell','settings','put','global','auto_time','0');adb('shell','setprop','persist.sys.timezone','Europe/Tallinn')
    start(6);adb('shell','input','keyevent','HOME');adb('shell','date','011507582027.00');adb('shell','am','broadcast','-a','android.intent.action.TIME_SET');time.sleep(3);print('date',adb('shell','date').strip(),'alarm',alarm())
    adb('shell','am','kill',A);print('process',adb('shell','pidof',A).strip() or 'not running')
    for i in range(30):
        time.sleep(20);n=notes()
        if any('morning' in x.lower() for x in n):break
    print('after',adb('shell','date').strip(),notes());adb('shell','cmd','statusbar','expand-notifications');time.sleep(3);shot('9-reminder');tap('This morning',6);shot('10-opened')
if step=='boot':
    adb('reboot');time.sleep(15);adb('wait-for-device','shell','while [ "$(getprop sys.boot_completed)" != 1 ]; do sleep 2; done');time.sleep(40);print('after restart',adb('shell','date').strip(),'alarm',alarm())
if step=='update':
    print(adb('install','-r','new.apk').strip(),adb('shell','dumpsys','package',A).split('versionName=')[1][:8]);time.sleep(5);print('alarm',alarm());start(12);tap('Settings');shot('11-updated')
