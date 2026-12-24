"""Validate the common skill format, executable assets and project-relative links."""
import ast,re,shutil,sys,json
from pathlib import Path
def check(root):
    doc=(root/'SKILL.md').read_text(encoding='utf-8')
    # This release has two plain, single-line fields. No external dependency is needed for setup.
    header=re.match(r'\A---\nname: ([a-z0-9-]+)\ndescription: ([^\r\n]+)\n---\n',doc)
    if not header:raise ValueError('Expected a plain skill name and description in SKILL.md.')
    data=dict(zip(('name','description'),header.groups()))
    assert set(data)=={'name','description'} and data['name']==root.name=='zelva-skill'
    assert re.fullmatch('[a-z0-9]+(-[a-z0-9]+)*',root.name) and len(root.name)<=64
    assert 0<len(data['description'])<=1024 and len(doc)<30000
    for p in root.rglob('*'):
        if p.name.startswith('._') or '__MACOSX' in p.parts or not p.is_file():continue
        if p.suffix=='.md':
            for link in re.findall(r'\]\(([^)]+)\)',p.read_text(encoding='utf-8')):
                if '://' not in link:assert (p.parent/link).is_file(),link
        if p.suffix=='.py':ast.parse(p.read_text(encoding='utf-8'))
        if p.suffix=='.json':json.loads(p.read_text(encoding='utf-8'))
    for file in ['scripts/sync.py','scripts/studio.py','scripts/render.py','scripts/finish.py','assets/fonts/Montserrat-ExtraBold.ttf','assets/example/voice.wav']:
        assert (root/file).stat().st_size>0,file
    print('Shared Agent Skills format, Claude Code fields and Codex fields passed',root)
if __name__=='__main__':
    check(Path(__file__).resolve().parents[1])
    if '--runtime' in sys.argv:
        import bpy,scipy,numpy,PIL,yaml
        fields=yaml.safe_load((Path(__file__).resolve().parents[1]/'SKILL.md').read_text(encoding='utf-8').split('---',2)[1])
        assert fields['name']=='zelva-skill' and set(fields)=={'name','description'}
        assert bpy.app.version[:2]==(5,3)
        assert shutil.which('ffmpeg') and shutil.which('ffprobe')
        print('Blender',bpy.app.version_string,'and media dependencies available')
