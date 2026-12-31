#!/usr/bin/env python3
"""mxhtml - write a Mendix page as semantic markup, get MDL out.

    python3 tools/mxhtml.py ui/<name>.mxhtml > mdlsource/<nn>-<name>.mdl

Every element becomes a native widget: a plain <div> a container, text a text widget,
anything that needs a real tag, attributes or events an HTML Element widget.

  <mx-page doc= name= title= url= layout= params= class=> / <mx-snippet name= params=>
  <mx-view data="microflow X.DS(...)">      data view
  <mx-call snippet="X.Y" params="A = $B"/>  snippet call
  <mx-raw> ... </mx-raw>                    literal MDL widgets
  <mx-field id= label= attr= err= change= [req ph hint type ac cls view]/>   labelled text box with its message
  <mx-times n="5"> ... __i__ ... </mx-times>    static repetition (1-based)
  if="expr"  class:="expr"  attr:="expr"  on:click="action"  for="data source"
  raw                                       render the subtree as one HTML template
  {{Attr}}                                  attribute of the context object
  @Attr in an expression                    $currentObject/Attr
"""
import re, sys
from html.parser import HTMLParser

VOID = {'img', 'input', 'br', 'hr'}
BUILTIN = 'div span p ul ol li a img h1 h2 h3 h4 h5 h6'.split()
EVENTS = {'click': 'onClick', 'submit': 'onSubmit', 'keydown': 'onKeyDown'}


class Node:
    def __init__(self, tag, attrs=(), text=None):
        self.tag, self.attrs, self.text, self.kids = tag, dict(attrs), text, []


class Tree(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=False)
        self.root = Node('root'); self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        n = Node(tag, [(k, '' if v is None else v) for k, v in attrs])
        self.stack[-1].kids.append(n)
        if tag not in VOID:
            self.stack.append(n)

    def handle_startendtag(self, tag, attrs):
        self.stack[-1].kids.append(Node(tag, [(k, '' if v is None else v) for k, v in attrs]))

    def handle_endtag(self, tag):
        if self.stack[-1].tag != tag:
            sys.exit(f'line {self.getpos()[0]}: </{tag}> closes <{self.stack[-1].tag}>')
        self.stack.pop()

    def _text(self, s): self.stack[-1].kids.append(Node('#', text=s))
    def handle_data(self, d): self._text(d)
    def handle_entityref(self, n): self._text(f'&{n};')
    def handle_charref(self, n): self._text(f'&#{n};')


def unescape(s):
    import html
    return html.unescape(s)


def q(s): return "'" + s.replace("'", "''") + "'"
def expr(e): return re.sub(r'(?<![\w@])@([A-Z]\w*)', r'$currentObject/\1', e.strip())


def template(s):
    """'text {{Attr}}' -> (MDL string, params)"""
    names, out, pos = [], '', 0
    for m in re.finditer(r'\{\{(.+?)\}\}', s):
        out += s[pos:m.start()].replace('{', '{{').replace('}', '}}')
        if m[1] not in names: names.append(m[1])
        out += '{%d}' % (names.index(m[1]) + 1); pos = m.end()
    out += s[pos:].replace('{', '{{').replace('}', '}}')
    return q(out), ', '.join('{%d} = %s' % (i + 1, n) for i, n in enumerate(names))


class Gen:
    def __init__(self): self.n = 0; self.out = []

    def name(self, kind):
        self.n += 1; return f'{kind}{self.n}'

    def emit(self, d, s): self.out.append('  ' * d + s)

    # -- helpers
    def merge(self, kids):
        res = []
        for k in kids:
            if k.tag == '#' and res and res[-1].tag == '#': res[-1] = Node('#', text=res[-1].text + k.text)
            else: res.append(k)
        out = []
        for k in res:
            if k.tag == '#':
                t = re.sub(r'\s+', ' ', k.text)
                if not t.strip() and '\n' in k.text: continue
                if not t: continue
                k = Node('#', text=t)
            out.append(k)
        return out

    def is_static(self, n):
        if n.tag == '#': return '{{' not in n.text
        if n.tag.startswith('mx-') or n.tag in ('thead', 'tbody', 'tr', 'th', 'td'): return False  # table parts lose their tags when they are inserted as text
        if any(k in ('if', 'for', 'raw') or k.endswith(':') or k.startswith('on:') or '{{' in v for k, v in n.attrs.items()): return False
        return all(self.is_static(k) for k in n.kids)

    def html(self, n):
        if n.tag == '#': return n.text
        a = ''.join(f' {k.replace("html-", "")}="{v}"' for k, v in n.attrs.items())
        return f'<{n.tag}{a}>' + ('' if n.tag in VOID else ''.join(self.html(k) for k in n.kids) + f'</{n.tag}>')

    def inner(self, n):
        s = ''.join(self.html(k) for k in n.kids)
        return s if n.tag == 'pre' else re.sub(r'\s*\n\s*', '', s).strip() if '\n' in s else s

    # -- widgets
    def kids(self, n, d):
        for k in self.merge(n.kids): self.node(k, d)

    def node(self, n, d):
        if n.tag == '#': return self.textwidget(n.text, d, {})
        f = getattr(self, 'w_' + n.tag.replace('-', '_'), None)
        if f: return f(n, d)
        return self.element(n, d)

    def common(self, a):
        p = []
        if a.get('class'): p.append('Class: ' + q(a['class']))
        if a.get('style'): p.append('Style: ' + q(a['style']))
        if 'class:' in a: p.append('DynamicClasses: ' + expr(a['class:']))
        if 'if' in a: p.append('Visible: ' + expr(a['if']))
        return p

    def textwidget(self, text, d, a, mode=None):
        c, ps = template(unescape(text))
        if re.fullmatch(r"'\w+(\.\w+)+'", c):  # 'module.info' would be read as an attribute path
            tag = mode.lower() if mode and mode != 'Paragraph' else 'p' if mode else 'span'
            p = [f"tagName: '{tag}'", "tagContentMode: 'innerHTML'", 'tagContentHTML: ' + c]
            return self.emit(d, f"htmlelement {self.name('html')} ({', '.join(p + self.common(a))}) {{ }}")
        p = ['Content: ' + c]
        if ps: p.append(f'ContentParams: ({ps})')
        if mode: p.append('RenderMode: ' + mode)
        self.emit(d, f"dynamictext {self.name('txt')} ({', '.join(p + self.common(a))})")

    def element(self, n, d):
        a = n.attrs; kids = self.merge(n.kids)
        plain = set(a) <= {'class', 'style', 'class:', 'if'}
        only_text = len(kids) == 1 and kids[0].tag == '#'
        if plain and only_text and n.tag in ('span', 'h1', 'h2', 'h3', 'h4', 'p'):
            return self.textwidget(kids[0].text, d, a, {'p': 'Paragraph'}.get(n.tag, n.tag.upper() if n.tag != 'span' else None))
        raw = 'raw' in a or (bool(kids) and all(self.is_static(k) for k in kids)) or n.tag == 'pre'
        if plain and n.tag == 'div' and not raw:
            p = self.common(a)
            self.emit(d, f"container {self.name('ctn')}{' (' + ', '.join(p) + ')' if p else ''} {{")
            self.kids(n, d + 1); return self.emit(d, '}')
        rep = 'for' in a
        p = [f"tagName: '{n.tag}'"] if n.tag in BUILTIN else ["tagName: '__customTag__'", f"tagNameCustom: '{n.tag}'"]
        if rep: p += ['tagUseRepeat: true', f"tagContentRepeatDataSource: {a['for']}"]
        r = 'Repeat' if rep else ''
        if raw and kids:
            c, ps = template(self.inner(n))
            p += ["tagContentMode: 'innerHTML'", f'tagContent{r}HTML: {c}']
            if ps: p.append(f'tagContent{r}HTMLParams: ({ps})')
        p += self.common({k: v for k, v in a.items() if not (rep and k == 'class:')})
        self.emit(d, f"htmlelement {self.name('html')} ({', '.join(p)}) {{")
        if rep and 'class:' in a: self.attr(d + 1, 'class', expr(a['class:']), 'Repeat')
        for k, v in a.items():
            if k in ('class', 'style', 'class:', 'if', 'for', 'raw'): continue
            if k == 'html-for': k = 'for'  # for= itself is the repeat
            if v == '': self.attr(d + 1, k, "''", r); continue  # an empty template is refused (CE0463)
            if k.startswith('on:'):
                act = 'eventAction' + r
                stop = ', eventPreventDefault: false, eventStopPropagation: false' if k.endswith('.pass') else ''
                self.emit(d + 1, f"event {self.name('ev')} (eventName: '{EVENTS[k[3:].split('.')[0]]}', {act}: {v}{stop})")
            elif k.endswith(':'): self.attr(d + 1, k[:-1], expr(v), r)
            elif '{{' in v:
                c, ps = template(v)
                self.emit(d + 1, f"attribute {self.name('at')} (attributeName: '{k}', attributeValueType: 'template', attributeValueTemplate{r}: {c}, attributeValueTemplate{r}Params: ({ps}))")
            else:
                c, _ = template(v)
                self.emit(d + 1, f"attribute {self.name('at')} (attributeName: '{k}', attributeValueType: 'template', attributeValueTemplate{r}: {c})")
        if kids and not raw:
            self.emit(d + 1, f"tagcontent{r.lower()}container {self.name('slot')} {{")
            self.kids(n, d + 2); self.emit(d + 1, '}')
        self.emit(d, '}')

    def attr(self, d, k, e, r):
        self.emit(d, f"attribute {self.name('at')} (attributeName: '{k}', attributeValueType: 'expression', attributeValueExpression{r}: {e})")

    def w_mx_view(self, n, d):
        p = ['DataSource: ' + n.attrs['data']] + self.common(n.attrs)
        self.emit(d, f"dataview {n.attrs.get('name') or self.name('dv')} ({', '.join(p)}) {{")
        self.kids(n, d + 1); self.emit(d, '}')

    def w_mx_call(self, n, d):
        ps = f", Params: ({n.attrs['params']})" if 'params' in n.attrs else ''
        wrap = 'if' in n.attrs
        if wrap: self.emit(d, f"container {self.name('ctn')} (Visible: {expr(n.attrs['if'])}) {{")
        self.emit(d + wrap, f"snippetcall {self.name('snip')} (Snippet: {n.attrs['snippet']}{ps})")
        if wrap: self.emit(d, '}')

    def w_mx_raw(self, n, d):
        t = re.sub(r'__name__', lambda m: self.name('w'), unescape(''.join(self.html(k) for k in n.kids)).strip())
        for l in t.split('\n'): self.emit(d, l.strip())

    def w_mx_field(self, n, d):
        a = {'cls': '', 'ph': '', 'view': '$currentObject', **n.attrs}
        extra = ''.join(f' data-{k}="{a[k]}"' for k in ('type', 'ac') if k in a) + (' data-req="true"' if 'req' in a else '')
        err = a.get('err'); bad = f"{a['view']}/{err} != empty and {a['view']}/{err} != ''"
        invalid = f""" class:="if {bad} then 'invalid' else ''\"""" if err else ''
        ph = a['ph'].replace("'", "''")
        s = (f'<div class="field {a["cls"]}" data-field="{a["id"]}"{extra}{invalid}><label html-for="f-{a["id"]}">{a["label"]}' + (' <span class="c-error" aria-hidden="true">*</span>' if 'req' in a else '') +
             f'</label><div class="prompt-wrap"><mx-raw>textbox __name__ (Attribute: "{a["attr"]}", Placeholder: \'{ph}\', {a["change"]})</mx-raw></div>' + (f'<div class="hint">{a["hint"]}</div>' if 'hint' in a else '') +
             (f'<div class="field-error" id="e-{a["id"]}" role="alert" if="{bad}"><span class="ms sm" aria-hidden="true">error</span><mx-view data="{a["view"]}">{{{{{err}}}}}</mx-view></div>' if err else '') + '</div>')
        t = Tree(); t.feed(s); t.close()
        for k in t.root.kids: self.node(k, d)

    def w_mx_times(self, n, d):
        import copy
        def sub(k, i):
            k = copy.copy(k); s = str(i)
            if k.text: k.text = k.text.replace('__i__', s)
            k.attrs = {a: v.replace('__i__', s) for a, v in k.attrs.items()}
            k.kids = [sub(x, i) for x in k.kids]; return k
        for i in range(1, int(n.attrs['n']) + 1):
            for k in self.merge(n.kids): self.node(sub(k, i), d)

    def doc(self, n):
        a = n.attrs; self.n = 0
        if n.tag == 'mx-snippet':
            h = f"create or modify snippet {a['name']}" + (f" (Params: ({a['params']}))" if a.get('params') else '')
        else:
            p = [f"Title: {q(unescape(a['title']))}", f"Layout: {a.get('layout', 'Storefront.Shell')}"]
            if a.get('params'): p.append(f"Params: ({a['params']})")
            if 'url' in a: p.append(f"Url: '{a['url']}'")
            if a.get('class'): p.append(f"Class: '{a['class']}'")
            h = f"create or modify page {a['name']} ({', '.join(p)})"
        if a.get('doc'): self.emit(0, f"/** {unescape(a['doc'])} */")
        self.emit(0, h + ' {'); self.kids(n, 1); self.emit(0, '};'); self.emit(0, '')


def main():
    g = Gen()
    for f in sys.argv[1:]:
        t = Tree(); t.feed(open(f, encoding='utf-8').read()); t.close()
        if len(t.stack) > 1: sys.exit(f'{f}: <{t.stack[-1].tag}> is not closed')
        for k in t.root.kids:
            if k.tag.startswith('mx-'): g.doc(k)
    print('mdl 1;\n\n-- Generated by tools/mxhtml.py from ' + ', '.join(sys.argv[1:]) + ' - edit that file, not this one.\n')
    print('\n'.join(g.out))


main()
