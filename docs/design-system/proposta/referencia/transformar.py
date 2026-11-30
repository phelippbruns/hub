"""Aplica o design novo aos retratos do Hub: papeis de cor, tema escuro, materiais, lista agrupada e botao de tema."""
import re
import sys
from pathlib import Path
from bs4 import BeautifulSoup, Comment

SRC = Path(sys.argv[1])
OUT = Path(sys.argv[2])
OUT.mkdir(parents=True, exist_ok=True)

BG_RE = re.compile(r'^(bg-|from-)')


def cls(el):
    c = el.get('class')
    if c is None:
        return []
    return list(c) if isinstance(c, list) else c.split()


def setc(el, lst):
    seen, out = set(), []
    for x in lst:
        if x and x not in seen:
            seen.add(x)
            out.append(x)
    el['class'] = out


def swap(el, mapping, add=()):
    c = [mapping.get(x, x) for x in cls(el)]
    c = [x for x in c if x is not None]
    setc(el, c + list(add))


def has_bg(el):
    return any(x.startswith('bg-') and x not in ('bg-cover', 'bg-center') and not x.startswith('bg-linear') for x in cls(el))


def walk_until_bg(el, fn):
    """Aplica fn aos descendentes, parando em quem tem fundo proprio."""
    for ch in el.find_all(True, recursive=False):
        if has_bg(ch):
            continue
        fn(ch)
        walk_until_bg(ch, fn)


def is_avatar(el):
    return 'hub-forma-perfil' in cls(el) and 'size-postThumb' not in cls(el)


def transformar(soup, nome):
    # 1. Cartoes de destaque (Hot Topic e abertura do topico)
    destaques = [a for a in soup.find_all(['article', 'div', 'span']) if 'bg-ink' in cls(a) and not is_avatar(a)
                 and ('rounded-md' in cls(a) or ('rounded-sm' in cls(a) and ('p-3' in cls(a) or 'p-2' in cls(a))))]
    for d in destaques:
        swap(d, {'bg-ink': 'bg-destaque', 'text-paper': 'text-onDestaque'}, add=['hub-destaque'] if d.name == 'article' else [])
        for el in d.find_all(True):
            if is_avatar(el) and 'bg-ink' in cls(el):
                swap(el, {'bg-ink': 'bg-sun', 'text-paper': 'text-onAccent'})
            swap(el, {'text-inkMutedOnDark': 'text-onDestaqueMuted', 'border-inkLine': 'border-destaqueLine',
                      'border-paper': 'border-onDestaque', 'text-paper': 'text-onDestaque'})

    for el in soup.find_all(True):
        c = cls(el)
        if not c:
            continue
        # 2. Avatares
        if is_avatar(el) and 'bg-ink' in c:
            swap(el, {'bg-ink': 'bg-avatar', 'text-paper': 'text-onAvatar'})
            continue
        # 3. Preenchimento primario
        if 'bg-ink' in c:
            swap(el, {'bg-ink': 'bg-fillPrimary', 'text-paper': 'text-onPrimary', 'border-ink': 'border-fillPrimary'})
            for k in el.find_all(True):
                swap(k, {'bg-paper': 'bg-onPrimary', 'text-paper': 'text-onPrimary'})
            continue
        # 4. Restos de papel antigo
        swap(el, {'text-inkMutedOnDark': 'text-onDestaqueMuted', 'border-inkLine': 'border-destaqueLine',
                  'from-ink/80': 'from-veu/80', 'to-ink/20': 'to-veu/20'})

    # 5. Texto sobre lavender e sun e sempre onAccent
    for el in soup.find_all(True):
        c = cls(el)
        if any(x in c for x in ('bg-lavender', 'bg-sun')):
            swap(el, {'text-ink': 'text-onAccent'})
            walk_until_bg(el, lambda k: swap(k, {'text-ink': 'text-onAccent'}))

    # 6. Capa da comunidade: titulo sempre branco, botoes em vidro
    for capa in soup.find_all(class_='min-h-cover'):
        for el in capa.find_all(True):
            swap(el, {'text-paper': 'text-white'})
            if 'bg-paper' in cls(el) and el.name == 'button':
                swap(el, {'bg-paper': 'bg-vidro', 'border-paper': 'border-transparent'}, add=['backdrop-blur-xl', 'backdrop-saturate-150'])
    for el in soup.find_all(class_='h-cover'):
        pass

    # 7. Contribuicoes: a sua e a dos outros
    for a in soup.find_all('article'):
        c = cls(a)
        if 'touch-manipulation' in c and 'bg-surfacePage' in c:
            swap(a, {'bg-surfacePage': 'bg-surfaceOwn'}, add=['hub-propria'])

    # 8. Materiais: barra de abas fixa, barra do compositor e barra lateral
    for el in soup.find_all(True):
        c = cls(el)
        if 'sticky' in c and 'bg-surfacePage' in c:
            swap(el, {'bg-surfacePage': 'bg-vidroPage'}, add=['backdrop-blur-xl', 'backdrop-saturate-150'])
        if 'hub-nav' in c and 'bg-paper' in c:
            swap(el, {'bg-paper': 'bg-vidro', 'border-r': None, 'border-r-line': None, 'border-r-transparent': None,
                      'hover:border-r-line': None, 'has-[:focus-visible]:border-r-line': None},
                 add=['backdrop-blur-xl', 'backdrop-saturate-150'])
        # Busca: campo preenchido, sem contorno
        if 'hub-campo-busca' in c:
            swap(el, {'bg-paper': 'bg-fillGray', 'border-inkMuted': None, 'border': None})
        if el.name == 'input' and el.get('type') == 'search' and 'border-inkMuted' in c:
            swap(el, {'bg-paper': 'bg-fillGray', 'border-inkMuted': None, 'border': None}, add=['hub-busca'])
        # Campo da Cabine: contorno leve
        if 'hub-campo-cabine' in c:
            swap(el, {'border-inkMuted': 'border-line'})

    # 9. Filtros nao pressionados viram botao cinza tingido, sem contorno
    for b in soup.find_all('button', attrs={'aria-pressed': 'false'}):
        c = cls(b)
        if 'bg-paper' in c and 'border-line' in c and 'rounded-pill' in c:
            swap(b, {'bg-paper': 'bg-fillGray', 'border-line': None, 'border': None})

    # 10. Abertura do topico em Bricolage
    for a in soup.find_all('article'):
        if 'hub-destaque' in cls(a):
            h = a.find('h1')
            if h is not None:
                swap(h, {'text-title': 'text-topicTitle'})

    # 11. Imagem do retrato que nao veio junto
    for img in soup.find_all('img'):
        if img.get('src', '').startswith('../ativos/'):
            img['src'] = PLACEHOLDER

    # 12. Inicio: Novas no Hub como lista agrupada
    if nome == 'inicio-cheio.html':
        h = soup.find('h2', string='Novas no Hub')
        if h is not None:
            cab = h.find_parent('div')
            linhas = []
            sib = cab.find_next_sibling()
            while sib is not None and 'bg-paper' in cls(sib) and sib.name == 'div':
                linhas.append(sib)
                sib = sib.find_next_sibling()
            if linhas:
                grupo = soup.new_tag('div')
                grupo['class'] = ['hub-grupo', 'bg-paper', 'rounded-md', 'overflow-hidden']
                grupo['style'] = '--recuo: 68px'
                linhas[0].insert_before(grupo)
                for l in linhas:
                    grupo.append(l.extract())
                    swap(l, {'bg-paper': None, 'rounded-sm': None, 'hover:ring-lavender': None, 'hover:ring-2': None,
                             'hover:ring-inset': None}, add=['hover:bg-lavenderSoft'])


HASH_SVG = ('<svg viewBox="0 0 1024 1024" aria-hidden="true" class="size-full"><path transform="translate(514.76,514.10) scale(0.62,-0.62) translate(-316.5,-330.0)" '
            'fill="currentColor" d="M271 0 313 158H212L170 0H32L74 158H16V273H105L143 413H39V526H173L209 660H347L311 526H412L448 660H586L550 526H617V413H520L482 273H594V158H451L409 0ZM243 273H344L382 413H281Z"></path></svg>')


def botao_entrar(nome, membro=False):
    """Entrar na comunidade em lista: capsula no padrao Apple com a marca # dentro."""
    if membro:
        return ('<button type="button" aria-pressed="true" aria-label="Membro de ' + nome + '. Toque para sair" '
                'class="hub-entrar bg-sun text-onAccent text-label rounded-pill relative inline-flex h-controlXs shrink-0 cursor-pointer items-center gap-2 pr-3 pl-1 font-semibold '
                'transition-transform duration-150 active:scale-95 motion-reduce:transition-none after:absolute after:-inset-1 after:content-[\'\']">'
                '<span aria-hidden="true" class="bg-veu text-sun rounded-pill inline-grid size-[28px] place-items-center">' + HASH_SVG + '</span>Membro</button>')
    return ('<button type="button" aria-pressed="false" aria-label="Entrar em ' + nome + '" '
            'class="hub-entrar bg-fillGray text-ink hover:bg-lavenderSoft text-label rounded-pill relative inline-flex h-controlXs shrink-0 cursor-pointer items-center gap-2 pr-3 pl-1 font-semibold '
            'transition-transform duration-150 active:scale-95 motion-reduce:transition-none after:absolute after:-inset-1 after:content-[\'\']">'
            '<span aria-hidden="true" class="bg-lavender text-onAccent rounded-pill inline-grid size-[28px] place-items-center">' + HASH_SVG + '</span>Entrar</button>')


def aplicar_entrar(soup):
    for b in soup.find_all('button', attrs={'aria-label': re.compile(r'^Entrar em ')}):
        if 'size-markCover' in cls(b):
            b.replace_with(BeautifulSoup(botao_entrar(b['aria-label'][len('Entrar em '):]), 'html.parser'))


SOBRE = """<section aria-labelledby="sobre-comunidade" class="bg-paper flex flex-col gap-2 rounded-md p-3">
<div class="flex flex-wrap items-baseline justify-between gap-2"><h2 id="sobre-comunidade" class="text-subtitle text-ink">Sobre</h2>
<p class="text-caption text-inkMuted">Criada por <a class="text-ink font-semibold" href="/dora">@dora</a> em outubro de 2026</p></div>
<p class="text-body text-ink wrap-anywhere">Um lugar para quem gosta de ver filme junto, mesmo cada um na sua casa. Toda sexta a gente escolhe o filme por enquete, assiste no mesmo horário e conversa nos tópicos depois. Vale clássico, vale filme esquecido, vale aquele que só você viu.</p>
<details class="bg-surfacePage rounded-sm"><summary class="text-bodyStrong text-ink cursor-pointer px-3 py-2">Regras da comunidade (5)</summary>
<ol class="text-body text-ink flex list-decimal flex-col gap-1 pr-3 pb-3" style="padding-left:36px">
<li>Avise spoiler no começo da contribuição.</li>
<li>Fale do filme, não de quem gostou ou não gostou dele.</li>
<li>Não indique onde baixar filme pirata.</li>
<li>O filme da sexta é escolhido por enquete. Sugestões vão no tópico da semana.</li>
<li>Comentário durante a sessão vai no tópico do evento, para não estragar o filme de quem atrasou.</li>
</ol></details></section>"""


def comunidade(soup):
    # meta do cabecalho: membros, contribuicoes e data de criacao
    a = soup.find('a', href='/c/cinema-de-quintal?aba=membros', class_='min-h-controlSm')
    if a is not None:
        p = a.parent
        for n in list(a.next_siblings):
            n.extract()
        p.append(' · 11 contribuições · criada em outubro de 2026')
    # Sobre e Regras no topo da coluna principal, antes de Topicos
    h = soup.find('h2', class_='text-subtitle', string=re.compile('^Tópicos'))
    if h is None:
        h = [x for x in soup.find_all('h2') if x.get_text().startswith('Tópicos')][0]
    coluna = h.find_parent('div', class_='flex-1')
    coluna.insert(0, BeautifulSoup(SOBRE, 'html.parser'))
    # Proximo evento leva para o evento
    for link in soup.find_all('a', string='Confirmar presença'):
        link.string = 'Ver evento'


def galeria_entrar(soup):
    h = soup.find('h3', string='Marcas de nível')
    if h is None:
        return
    grade = h.find_next_sibling('div')
    bloco = ('<h3 class="text-caption text-inkMuted">Entrar na comunidade, em lista (proposta)</h3>'
             '<div class="bg-paper flex w-full flex-wrap items-center gap-3 rounded-sm p-3">'
             + botao_entrar('Música Eletrônica') + botao_entrar('Música Eletrônica', membro=True) +
             '<span class="text-caption text-inkMuted">Visitante: cápsula cinza com a marca # em lavender. Membro: cápsula sun com a marca # escura.</span></div>')
    grade.insert_after(BeautifulSoup(bloco, 'html.parser'))


INFO_SVG = ('<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" '
            'stroke-linejoin="round" aria-hidden="true" class="size-iconSm"><circle cx="12" cy="12" r="9"></circle><path d="M12 11v5.5"></path>'
            '<circle cx="12" cy="7.6" r="0.6" fill="currentColor"></circle></svg>')


def botao_info(rotulo, titulo, texto, lado='baixo'):
    return ('<button type="button" data-dica-info aria-label="' + rotulo + '" data-dica-titulo="' + titulo + '" data-dica="' + texto + '" '
            'data-dica-lado="' + lado + '" class="text-inkMuted hover:text-ink relative inline-grid size-icon shrink-0 cursor-pointer place-items-center '
            'rounded-pill align-middle after:absolute after:-inset-3 after:content-[\'\']">' + INFO_SVG + '</button>')


def dica(el, texto, titulo=None, lado=None):
    if el is None:
        return
    el['data-dica'] = texto
    if titulo:
        el['data-dica-titulo'] = titulo
    if lado:
        el['data-dica-lado'] = lado


def por_rotulo(soup, inicio):
    return soup.find_all(attrs={'aria-label': re.compile('^' + re.escape(inicio))})


def aplicar_dicas(soup, nome):
    # Topico: estrela, ordem, seguir e ferramentas do campo
    for b in por_rotulo(soup, 'Dar estrela'):
        dica(b, 'Uma por pessoa em cada contribuição. Toque de novo para retirar. Dois toques no cartão também dão estrela.', 'Estrela')
    dica(soup.find(attrs={'aria-label': 'Ordenar por mais estrelas'}), 'Contribuições com mais estrelas primeiro.')
    dica(soup.find(attrs={'aria-label': re.compile('^Ordenar por data')}), 'Mais novas primeiro. Toque de novo para ver as mais antigas.')
    for b in por_rotulo(soup, 'Seguir o tópico'):
        dica(b, 'As novidades aparecem no seu Início e o tópico fica salvo na sua Coleção. Contribuir não segue o tópico.', 'Seguir tópico', 'baixo')
    for b in soup.find_all(attrs={'aria-label': 'Adicionar imagem'}):
        if b.name == 'button':
            dica(b, 'JPEG, PNG ou WebP, até 4 MB. Uma por contribuição.', 'Imagem')
    for b in soup.find_all('button', attrs={'aria-label': 'Adicionar GIF'}):
        dica(b, 'Um GIF por contribuição. Ele fica parado e só toca quando alguém passa o mouse.', 'GIF')
    for b in por_rotulo(soup, 'Compartilhar'):
        dica(b, 'Compartilhar', lado='baixo')
    for b in soup.find_all('button', attrs={'aria-label': 'Fechar tópico'}):
        dica(b, 'Fechar tópico', lado='baixo')

    # Comunidade: filtros e marca de membro
    for b in soup.find_all('button', attrs={'aria-pressed': True}):
        t = b.get_text(strip=True)
        if t == 'Em alta':
            dica(b, 'Tópicos com mais contribuições primeiro.')
        elif t == 'Recentes':
            dica(b, 'Tópicos criados por último primeiro.')
        elif t == 'Seguindo':
            dica(b, 'Só os tópicos que você segue nesta comunidade.')
    for b in por_rotulo(soup, 'Membro de Cinema de Quintal'):
        dica(b, 'Você é membro. Toque no # para sair da comunidade.', 'Membro')

    # Inicio: Hot Topics e Entrar
    h = soup.find('h2', string='Hot Topics')
    if h is not None:
        swap(h, {}, add=['inline-flex', 'items-center', 'gap-2'])
        h.append(BeautifulSoup(botao_info('O que é Hot Topic', 'Hot Topic',
            'O tópico com mais pessoas diferentes contribuindo ontem. Ele vira à meia-noite e não vence dois dias seguidos.'), 'html.parser'))
    for b in soup.find_all('button', class_='hub-entrar'):
        if b.get('aria-pressed') == 'false':
            dica(b, 'Entrando, você contribui nos tópicos e pode criar os seus.', 'Entrar na comunidade')

    # Perfil: status
    for b in soup.find_all('button'):
        if b.get_text(strip=True) == 'Definir status':
            dica(b, 'Um status curto: o que você está ouvindo, lendo, assistindo ou fazendo agora. Pode ser um dos prontos ou um seu.', 'Status', 'baixo')

    # Cabine: convites
    for b in soup.find_all('button', attrs={'role': 'tab'}):
        if b.get_text(strip=True) == 'Convites':
            dica(b, 'Pedidos para conversar. A Cabine só começa quando a pessoa aceita, e quem convidou não é avisado da recusa.', 'Convites', 'baixo')


DICA_GALERIA = """<section class="flex flex-col gap-3"><h2 class="text-title text-ink">Dica</h2>
<p class="text-body text-inkMuted">Explica uma funcionalidade no lugar em que ela está. Passe o mouse, use Tab ou toque no ícone de informação nos exemplos.</p>
<div class="grid grid-cols-2 gap-3">
<div class="bg-surfacePage flex flex-col items-start gap-3 rounded-md p-3"><h3 class="text-caption text-inkMuted">Só rótulo, em botão de ícone</h3>
<div class="flex items-end gap-3"><div class="hub-dica hub-dica--estatica" data-lado="baixo" style="--seta-x:50%"><p class="hub-dica-titulo"></p><p class="hub-dica-texto">Compartilhar</p><span class="hub-dica-seta" style="top:-4px"></span></div></div>
<p class="text-caption text-inkMuted">Para ícone sem texto. Uma ou duas palavras, sem título.</p></div>
<div class="bg-surfacePage flex flex-col items-start gap-3 rounded-md p-3"><h3 class="text-caption text-inkMuted">Com título, explicando a regra</h3>
<div class="hub-dica hub-dica--estatica" data-lado="baixo" style="--seta-x:30px"><p class="hub-dica-titulo">Estrela</p><p class="hub-dica-texto">Uma por pessoa em cada contribuição. Toque de novo para retirar.</p><span class="hub-dica-seta" style="top:-4px"></span></div>
<p class="text-caption text-inkMuted">Título com o nome da funcionalidade; texto com a regra.</p></div>
<div class="bg-surfacePage flex flex-col items-start gap-2 rounded-md p-3 col-span-full"><h3 class="text-caption text-inkMuted">Ao vivo</h3>
<div class="flex flex-wrap items-center gap-4">
<span class="text-bodyStrong text-ink inline-flex items-center gap-2">Hot Topic INFO_HOT</span>
<button type="button" aria-label="Dar estrela. 7 estrelas." data-dica-titulo="Estrela" data-dica="Uma por pessoa em cada contribuição. Toque de novo para retirar. Dois toques no cartão também dão estrela." class="h-controlLg text-inkMuted hover:bg-lavenderSoft inline-flex cursor-pointer items-center gap-2 rounded-sm px-2"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="size-icon"><path d="M12 3l2.8 5.7 6.2.9-4.5 4.4 1.1 6.2L12 17.3 6.4 20.2l1.1-6.2L3 9.6l6.2-.9z"></path></svg><span class="text-bodyStrong text-ink">7</span></button>
<button type="button" aria-label="Compartilhar" data-dica="Compartilhar" class="bg-paper text-ink rounded-pill grid size-btnRound cursor-pointer place-items-center"><svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" class="size-icon"><path d="M12 15V4M7 9l5-5 5 5"></path><path d="M5 13v6h14v-6"></path></svg></button>
</div></div>
<div class="bg-paper col-span-full flex flex-col gap-2 rounded-md p-3"><h3 class="text-bodyStrong text-ink">Regras de uso</h3>
<ol class="text-body text-ink flex list-decimal flex-col gap-1" style="padding-left:22px">
<li>A dica explica; não substitui o rótulo. Se a função precisa de nome visível, ela ganha texto, não dica.</li>
<li>Até duas frases curtas, cerca de 140 caracteres. Título só quando a dica explica uma regra.</li>
<li>Abre com o mouse depois de 400 ms, na hora com Tab e ao tocar no ícone de informação. Em botão de ação, só com toque longo.</li>
<li>Fecha com Esc, ao tirar o mouse, ao rolar a tela e ao tocar fora. O mouse pode entrar na dica sem que ela feche.</li>
<li>Nunca guarda informação essencial: no celular quase ninguém faz toque longo. O ícone de informação é o caminho no toque.</li>
<li>Nunca dentro de um link, como o cartão do Hot Topic: botão dentro de âncora é HTML inválido.</li>
<li>Cor: ink com texto paper no claro (16,8:1); #3A3456 com texto #F3F1FF no escuro (10,4:1).</li>
</ol></div>
</div></section>"""


def galeria_dica(soup):
    h = soup.find('h2', string='Componentes')
    if h is None:
        return
    html = DICA_GALERIA.replace('INFO_HOT', botao_info('O que é Hot Topic', 'Hot Topic',
        'O tópico com mais pessoas diferentes contribuindo ontem. Ele vira à meia-noite e não vence dois dias seguidos.'))
    h.find_parent('section').insert_before(BeautifulSoup(html, 'html.parser'))


PLACEHOLDER = ("data:image/svg+xml;utf8," +
               "<svg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 213 213'><rect width='213' height='213' fill='%23A69CFB'/>"
               "<circle cx='150' cy='62' r='22' fill='%23FFD95E'/><path d='M0 170 L70 105 L120 150 L160 120 L213 165 V213 H0Z' fill='%231E1A33'/></svg>")

MOON = ('<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" '
        'stroke-linejoin="round" aria-hidden="true" class="size-iconNav hub-tema-escuro"><path d="M20.5 14.2A8.5 8.5 0 0 1 9.8 3.5a8.5 8.5 0 1 0 10.7 10.7z"></path></svg>')
SUN = ('<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" '
       'stroke-linejoin="round" aria-hidden="true" class="size-iconNav hub-tema-claro"><circle cx="12" cy="12" r="4"></circle>'
       '<path d="M12 2.5v2M12 19.5v2M4.6 4.6l1.4 1.4M18 18l1.4 1.4M2.5 12h2M19.5 12h2M4.6 19.4 6 18M18 6l1.4-1.4"></path></svg>')

BOTAO_NAV = ('<button type="button" data-hub-alternar-tema aria-pressed="false" aria-label="Modo escuro" '
             'class="rounded-pill text-label h-navItem text-inkMuted hover:bg-surfacePage flex cursor-pointer items-center gap-2 font-semibold">'
             '<span class="w-navItemBox grid shrink-0 place-items-center">' + MOON + SUN + '</span>'
             '<span data-hub-tema-rotulo class="whitespace-nowrap opacity-0 transition-opacity duration-100 ease-in-out group-hover/nav:opacity-100 '
             'group-has-[:focus-visible]/nav:opacity-100 motion-reduce:transition-none">Modo escuro</span></button>')

BOTAO_GALERIA = ('<button type="button" data-hub-alternar-tema aria-pressed="false" '
                 'class="rounded-pill bg-fillGray text-ink text-label inline-flex min-h-controlSm cursor-pointer items-center gap-2 self-start px-3 font-semibold">'
                 + MOON.replace('size-iconNav', 'size-icon') + SUN.replace('size-iconNav', 'size-icon') +
                 '<span data-hub-tema-rotulo>Modo escuro</span></button>')

FORMA = Path(__file__).with_name('forma-perfil.txt').read_text().strip()
SVG_DEFS = ('<svg width="0" height="0" aria-hidden="true" style="position:absolute"><defs>'
            '<clipPath id="hubFormaPerfil" clipPathUnits="objectBoundingBox"><path d="' + FORMA + '"></path></clipPath></defs></svg>')

HEAD_SCRIPT = """<script>(function(){var t=null;try{t=localStorage.getItem('hub-tema')}catch(e){}
var e=t?t==='escuro':window.matchMedia('(prefers-color-scheme: dark)').matches;
document.documentElement.classList.toggle('escuro',e)})()</script>"""

BODY_SCRIPT = """<script>(function(){var r=document.documentElement;
function pintar(){var e=r.classList.contains('escuro');
document.querySelectorAll('[data-hub-alternar-tema]').forEach(function(b){b.setAttribute('aria-pressed',e?'true':'false');
b.setAttribute('aria-label',e?'Modo claro':'Modo escuro');var l=b.querySelector('[data-hub-tema-rotulo]');if(l)l.textContent=e?'Modo claro':'Modo escuro'});
var m=document.querySelector('meta[name="theme-color"]');if(m)m.setAttribute('content',e?'#0E0C18':'#F1EEFF')}
document.addEventListener('click',function(ev){var b=ev.target.closest('[data-hub-alternar-tema]');if(!b)return;
var e=!r.classList.contains('escuro');r.classList.toggle('escuro',e);try{localStorage.setItem('hub-tema',e?'escuro':'claro')}catch(x){}pintar()});
pintar()})()</script>"""

FONTES = ''

NOTA = """
  VERSÃO PROPOSTA (29/11/2026): design novo aplicado sobre o retrato abaixo.
  Tema claro e escuro por papel de cor, títulos em Bricolage (escala
  anterior) e texto de cartão na fonte do sistema (escala nova), vidro nas barras fixas e botão de tema
  (na barra lateral; na galeria, no cabeçalho). Não é saída do
  npm run referencia: é proposta, para decidir.
"""

for f in sorted(SRC.glob('*.html')):
    raw = f.read_text(encoding='utf-8')
    soup = BeautifulSoup(raw, 'html.parser')
    if f.name in ('comunidade-cheia.html', 'topico-no-painel.html'):
        comunidade(soup)
    aplicar_entrar(soup)
    if f.name == 'design-galeria.html':
        galeria_entrar(soup)
    transformar(soup, f.name)
    aplicar_dicas(soup, f.name)
    if f.name == 'design-galeria.html':
        galeria_dica(soup)

    for link in soup.find_all('link', href='../ativos/app.css'):
        link.decompose()
    for s in soup.find_all('script', src='../ativos/tema.js'):
        s.decompose()

    head = soup.head
    head.insert(0, BeautifulSoup(HEAD_SCRIPT, 'html.parser'))
    head.append(BeautifulSoup(FONTES + '<style data-hub-estilo>/*CSS*/</style>', 'html.parser'))

    body = soup.body
    body.insert(0, BeautifulSoup(SVG_DEFS, 'html.parser'))
    body.append(BeautifulSoup(BODY_SCRIPT, 'html.parser'))
    body.append(BeautifulSoup('<script>' + Path(__file__).with_name('dica.js').read_text() + '</script>', 'html.parser'))

    fim = soup.find('div', class_='mt-auto')
    if fim is not None and soup.find('nav', attrs={'aria-label': 'Navegação principal'}):
        fim.insert(0, BeautifulSoup(BOTAO_NAV, 'html.parser'))
    elif f.name == 'design-galeria.html':
        soup.find('header').append(BeautifulSoup(BOTAO_GALERIA, 'html.parser'))

    # ficha: marca a versao
    ficha = soup.find('details', attrs={'data-hub-ficha': True})
    resumo = ficha.find('summary') if ficha is not None else None
    if resumo is not None:
        resumo.string = resumo.get_text().replace('— ficha', '— ficha (versão proposta)')

    for c in soup.find_all(string=lambda t: isinstance(t, Comment) and 'RETRATO, não app' in t):
        c.replace_with(Comment(NOTA + c))

    (OUT / f.name).write_text(str(soup), encoding='utf-8')
    print('ok', f.name)
