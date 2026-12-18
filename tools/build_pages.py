"""Build the Pages demo from the standalone LUMEN frontends and demo data."""

import argparse
import json
import re
import shutil
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
SITE = ROOT / 'site'

# The local Nginx aliases point to the same Vite assets. Keep a single copy on Pages.
ASSET_PATH = re.compile(
    r'(?<=["\'`(])/(admin/(?:assets/|resources/|[^"\'` )<>]+\.(?:css|mp4|webp|woff2))'
    r'|(?:assets|resources|images|fonts|aperture-media)/|lumen-[\w-]+\.css'
    r'|auth-glass\.css|aperture\.svg|intro\.mp4)'
)


def replace_once(content, old, new, path):
    if content.count(old) != 1:
        raise ValueError(f'{path}: expected one occurrence of {old!r}')
    return content.replace(old, new, 1)


def convert(content, path, base):
    content = re.sub(r'^\s*"/(?:admin/)?assets/": "/(?:admin/)?resources/",?\n', '\n', content, flags=re.M)
    content = ASSET_PATH.sub(lambda match: base + '/' + re.sub(r'^(admin/)?assets/', r'\1resources/', match[1]), content)
    if path.name == 'index-50fe2aba.js':
        content = replace_once(content, 'history:Vq(`/`)', f'history:Vq(`{base}/`)', path)
        content = replace_once(content, 'cG=function(e){return`/`+e}',
                               f'cG=function(e){{return`{base}/`+e.replace(/^assets\\//,`resources/`)}}', path)
        content = replace_once(content, 'location.assign(`/`)', f'location.assign(`{base}/`)', path)
        content = content.replace('crs-customer', 'lumen-pages:customer')
    elif path.name == 'index-BCa-hqxj.js':
        content = replace_once(content, 'history:bX(`/admin/`)', f'history:bX(`{base}/admin/`)', path)
        content = replace_once(content, 'Vq=function(e){return`/admin/`+e}',
                               f'Vq=function(e){{return`{base}/admin/`+e.replace(/^assets\\//,`resources/`)}}', path)
        content = content.replace('crs-admin', 'lumen-pages:staff')
    if path.name in ('index-50fe2aba.js', 'index-BCa-hqxj.js'):
        content = replace_once(content, 'baseURL:e.baseURL??``,timeout:2e4',
                               'baseURL:e.baseURL??``,timeout:2e4,adapter:window.lumenDemoAdapter', path)
    if path.name == 'staff-login.js':
        content = content.replace('./assets/index-', './resources/index-')
        content = content.replace('href: "/admin/"', f'href: "{base}/admin/"')
    if path.suffix == '.js':
        content = re.sub(r'''(\bhref:\s*)(["'`])/\2''', lambda match: f'{match[1]}{match[2]}{base}/{match[2]}', content)
    if path.suffix == '.html':
        for route in ('/', '/equipment', '/catalog', '/admin/', '/admin/login'):
            target = route if route.endswith('/') else route + '/'
            content = content.replace(f'href="{route}"', f'href="{base}{target}"')
        content = content.replace("location.replace('/equipment')", f"location.replace('{base}/equipment/')")
        content = content.replace(r'/^\/admin\/login\/?$/.test(location.pathname)',
                                  f'location.pathname.replace(/\\/$/, "") === "{base}/admin/login"')
        if '<script type="module"' in content:
            content = content.replace(
                '<script type="module"',
                f'<script defer src="{base}/demo/api-adapter.js" data-base="{base}"></script>\n'
                '    <script type="module"',
                1,
            )
        content = content.replace(
            '</head>',
            f'<link rel="stylesheet" href="{base}/demo/launcher.css">\n'
            f'<script defer src="{base}/demo/launcher.js" data-base="{base}"></script>\n'
            '</head>',
        )
    return content


def prepare_entry(entry, route, output, base):
    hints = {
        '/catalog': (
            ('modulepreload', 'resources/Catalog-BAdHhAT9.js', ''),
            ('stylesheet', 'resources/Catalog-CWPvjmWz.css', ''),
            ('preload', 'demo/fixtures/public.json', ' as="fetch" crossorigin'),
        ),
        '/admin/login': (
            ('modulepreload', 'admin/staff-login.js', ''),
            ('preload', 'admin/staff-poster.webp', ' as="image"'),
        ),
    }
    links = []
    for rel, path, attributes in hints.get(route, ()):
        if not (output / path).is_file():
            raise ValueError(f'Missing {route} resource: {path}')
        links.append(f'    <link rel="{rel}" href="{base}/{path}"{attributes}>\n')
    return entry.replace('</head>', ''.join(links) + '</head>')


def copy_tree(source, output, base, *, assets_dir='resources'):
    for path in sorted(source.rglob('*')):
        if not path.is_file():
            continue
        relative = path.relative_to(source)
        if relative.parts[0] == 'assets':
            relative = Path(assets_dir, *relative.parts[1:])
        target = output / relative
        target.parent.mkdir(parents=True, exist_ok=True)
        if path.suffix in ('.html', '.css', '.js') and 'vendor' not in path.parts:
            target.write_text(convert(path.read_text(encoding='utf-8'), path, base), encoding='utf-8')
        else:
            shutil.copyfile(path, target)


def build(output, base):
    if output.exists():
        raise ValueError(f'Output already exists: {output}')
    frontend = SITE / 'frontend'
    copy_tree(frontend / 'customer', output, base)
    copy_tree(frontend / 'admin', output / 'admin', base)
    copy_tree(frontend / 'showroom', output / 'aperture-media', base, assets_dir='assets')
    shutil.copytree(SITE / 'demo', output / 'demo')

    customer_entry = (output / 'index.html').read_text(encoding='utf-8')
    staff_entry = (output / 'admin/console.html').read_text(encoding='utf-8')
    shutil.copyfile(output / 'aperture-media/index.html', output / 'index.html')
    shutil.copyfile(output / 'aperture-media/intro.mp4', output / 'intro.mp4')
    (output / 'aperture-media/intro.mp4').unlink()
    (output / 'aperture-media/index.html').unlink()
    (output / 'admin/console.html').unlink()
    (output / 'equipment').mkdir()
    (output / 'aperture-media/equipment.html').rename(output / 'equipment/index.html')

    routes = {'/me', '/admin/login', '/admin/403', '/not-found'}
    for snapshot in (output / 'demo/fixtures').glob('*.json'):
        routes.update(json.loads(snapshot.read_text(encoding='utf-8'))['routes'])
    for route in sorted(routes):
        if not re.fullmatch(r'/[a-zA-Z0-9_-]+(?:/[a-zA-Z0-9_-]+)*', route):
            raise ValueError(f'Invalid static route: {route}')
        target = output / route.lstrip('/') / 'index.html'
        target.parent.mkdir(parents=True, exist_ok=True)
        entry = staff_entry if route.startswith('/admin/') else customer_entry
        target.write_text(prepare_entry(entry, route, output, base), encoding='utf-8')

    (output / '404.html').write_text(
        '<!doctype html><html lang="zh-CN"><meta charset="utf-8">'
        '<meta name="viewport" content="width=device-width, initial-scale=1">'
        f'<title>页面不存在 · LUMEN</title><h1>页面不存在</h1><a href="{base}/">返回 LUMEN 首页</a></html>\n',
        encoding='utf-8',
    )
    (output / '.nojekyll').touch()
    print(f'Built {len(routes) + 3} LUMEN pages at {base or "/"}')


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--base-path', default='')
    parser.add_argument('--output', type=Path, required=True)
    args = parser.parse_args()
    base = args.base_path.rstrip('/')
    if base and not re.fullmatch(r'(?:/[a-zA-Z0-9_.-]+)+', base):
        parser.error('--base-path must be an absolute URL path')
    build(args.output, base)
