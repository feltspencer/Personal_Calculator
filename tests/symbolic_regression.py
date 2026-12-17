import sys,json
from pathlib import Path
sys.path.insert(0,str(Path(__file__).resolve().parents[1]))
from symbolic import calclab_eval
cases=[
('6th derivative',{'operation':'derivative','expression':'exp(x)','order':6},'exp(x)','ok'),
('antiderivative',{'operation':'integrate','expression':'sin(x)'},'-cos(x)','ok'),
('improper integral',{'operation':'definite','expression':'1/sqrt(x)','lower':'0','upper':'1'},'2','ok'),
('removable limit',{'operation':'limit','expression':'(1-cos(x))/x**2','point':'0'},'1/2','ok'),
('nonexistent two-sided',{'operation':'limit','expression':'1/x','point':'0'},'left: -oo; right: oo','does-not-exist'),
('positive infinity',{'operation':'limit','expression':'1/x**2','point':'0'},'oo','ok')]
rows=[]
for name,payload,exact,status in cases:
 r=json.loads(calclab_eval(json.dumps(payload)));rows.append({'name':name,'pass':r.get('exact')==exact and r.get('status')==status,'expected':exact,'actual':r.get('exact'),'status':r.get('status')})
print(json.dumps(rows,indent=2));sys.exit(0 if all(x['pass'] for x in rows) else 1)
