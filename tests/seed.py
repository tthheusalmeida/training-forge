"""Helper dos testes: grava um estado padrão quando não há nada, para a página não abrir no primeiro uso.
Chame depois dos add_init_script do próprio teste, para não passar na frente do que ele semeia."""

DEFAULT_STATE = '{"v":2,"settings":{},"plan":{},"logs":{},"weights":[]}'


def skip_onboarding(page):
    page.add_init_script("try { if (localStorage.getItem('forja.v1') === null) "
                         "localStorage.setItem('forja.v1', '%s'); } catch (error) {}" % DEFAULT_STATE)


HABITS_SECTION = '[data-action=selectTodaySection][data-key=habits]'
WORKOUT_SECTION = '[data-action=selectTodaySection][data-key=workout]'


def show_section(page, selector):
    """Troca a seção de Hoje (Treino | Hábitos) como a pessoa faria."""
    page.click(selector)


def open_settings_cards(page):
    """Deixa os cartões de Ajustes abertos, para os testes que mexem no conteúdo deles."""
    page.add_init_script("document.addEventListener('DOMContentLoaded', () => { "
                         "['appearance','profile','notifications','activities','habits','goals','habitGoals','data']"
                         ".forEach(key => { window.ForjaContext.openSections[key] = true; }); });")


def start_on_habits(page):
    """Abre Hoje já na seção Hábitos, nas suítes que só mexem em hábitos."""
    page.add_init_script("document.addEventListener('DOMContentLoaded', () => { "
                         "window.ForjaContext.todaySection = 'habits'; window.__forja.render(); });")
