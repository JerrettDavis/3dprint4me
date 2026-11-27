"""Offline Bambu CLI checks of house fixtures; no user app configuration or printer connection.

Run node scripts/christmas-slice-evidence.mjs first. CLI contract follows the
repository's existing fidget/vase checks and Bambu's Command-Line-Usage wiki.
"""
import argparse
import hashlib
import json
import os
from pathlib import Path
import subprocess
import tempfile
import zipfile

parser=argparse.ArgumentParser()
parser.add_argument('--binary',default='C:/Program Files/Bambu Studio/bambu-studio.exe')
parser.add_argument('--directory',type=Path,default=Path(__file__).resolve().parents[1]/'.private/christmas-slice-evidence')
parser.add_argument('--only',nargs='*')
parser.add_argument('--arrange',choices=['0','1'],default='1')
parser.add_argument('--tower-position',nargs=2,type=float,metavar=('X','Y'))
args=parser.parse_args()
root=args.directory.resolve()
manifest=json.loads((root/'models.json').read_text())
models=manifest['models']
if args.only:
    unknown=set(args.only)-{m['id'] for m in models}
    if unknown:raise SystemExit(f'Unknown fixtures: {sorted(unknown)}')
    models=[m for m in models if m['id'] in args.only]
binary=Path(args.binary).resolve()
binary_hash=hashlib.sha256(binary.read_bytes()).hexdigest()
reports=[]
for model in models:
    fixture=root/model['filename']
    if hashlib.sha256(fixture.read_bytes()).hexdigest()!=model['sha256']:
        raise SystemExit(f'Fixture changed after export: {model["id"]}')
    with zipfile.ZipFile(fixture) as archive:
        project=json.loads(archive.read('Metadata/project_settings.config'))
    output=Path(tempfile.mkdtemp(prefix=model['id']+'--slice-',dir=root))
    env=os.environ.copy()
    env['APPDATA']=str(output/'appdata')
    env['LOCALAPPDATA']=str(output/'localappdata')
    sliced_fixture=fixture
    if args.tower_position:
        project['wipe_tower_x']=[str(args.tower_position[0])]
        project['wipe_tower_y']=[str(args.tower_position[1])]
        sliced_fixture=output/'positioned-tower.3mf'
        with zipfile.ZipFile(fixture) as source,zipfile.ZipFile(sliced_fixture,'w',zipfile.ZIP_DEFLATED) as target:
            for item in source.infolist():
                target.writestr(item,json.dumps(project) if item.filename=='Metadata/project_settings.config' else source.read(item.filename))
    command=[str(binary),'--slice','0','--arrange',args.arrange,'--orient','0','--debug','2','--outputdir',str(output),str(sliced_fixture)]
    report={'id':model['id'],'fixtureSha256':model['sha256'],'binarySha256':binary_hash,
            'machine':project.get('printer_settings_id'),'process':project.get('print_settings_id'),
            'output':output.name,'arrange':args.arrange,'towerPosition':args.tower_position,
            'slicedFixtureSha256':hashlib.sha256(sliced_fixture.read_bytes()).hexdigest(),
            'exit':None,'return':None,'warnings':[]}
    try:
        with (output/'slicer.log').open('wb') as log:
            result=subprocess.run(command,stdout=log,stderr=subprocess.STDOUT,env=env,timeout=180,creationflags=getattr(subprocess,'CREATE_NO_WINDOW',0))
        report['exit']=result.returncode
        result_file=output/'result.json'
        if result_file.is_file():
            result=json.loads(result_file.read_text())
            report['return']=result.get('return_code')
            report['warnings']=[p['warning_message'] for p in result.get('sliced_plates',[]) if p.get('warning_message')]
            report['plates']=len(result.get('sliced_plates',[]))
        else:report['warnings']=['Slicer did not write result.json; inspect the local slicer log.']
    except subprocess.TimeoutExpired:
        report['exit']='timeout'
        report['warnings']=['Slicer exceeded the 180 second offline check.']
    reports.append(report)
    summary=root/('slicing-summary-selected.json' if args.only else 'slicing-summary.json')
    summary.write_text(json.dumps(reports,indent=2)+'\n')
    print(json.dumps(report),flush=True)
if any(r['exit']!=0 or r['return']!=0 or r['warnings'] for r in reports):raise SystemExit(1)
