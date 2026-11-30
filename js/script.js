/* ==========================================================
   Mappen: klik op een map om de uitleg links te tonen.
   Klik nog eens op dezelfde map (of druk op Escape) om terug te gaan.
   ========================================================== */
const mapItems = document.querySelectorAll('.map-item');
const standaard = document.querySelector('.stapel__standaard');
const details = document.querySelectorAll('.stapel__detail');

let gekozen = null;

function kiesMap(index) {
    gekozen = index;

    mapItems.forEach((item, i) => {
        const aan = i === index;
        item.classList.toggle('is-gekozen', aan);
        item.querySelector('.map__knop').setAttribute('aria-expanded', aan);
    });

    details.forEach((detail, i) => {
        detail.hidden = i !== index;
    });

    standaard.hidden = index !== null;
}

mapItems.forEach((item, i) => {
    item.querySelector('.map__knop').addEventListener('click', () => {
        kiesMap(gekozen === i ? null : i);
    });
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && gekozen !== null) kiesMap(null);
});


/* ==========================================================
   Ervaring: klik op een kaart om hem te openen.
   De route wordt hier getekend, zodat hij meegroeit met de open kaart.
   ========================================================== */
const scrollVenster = document.querySelector('.tijdlijn__scroll');
const baan = document.querySelector('.tijdlijn__baan');
const tlItems = [...document.querySelectorAll('.tl-item')];
const routeAfbeelding = baan.querySelector('.tl-route');

const FADE = 140;   // px: zo breed is de zachte rand links en rechts van de tijdlijn (open kaartjes houden hier afstand van)

const SVG_NS = 'http://www.w3.org/2000/svg';
const routeSvg = document.createElementNS(SVG_NS, 'svg');
const routeBasis = document.createElementNS(SVG_NS, 'path');
const routeVoortgang = document.createElementNS(SVG_NS, 'path');

routeSvg.setAttribute('class', 'tl-route');
routeSvg.setAttribute('aria-hidden', 'true');
routeBasis.setAttribute('class', 'tl-route__basis');
routeSvg.append(routeBasis, routeVoortgang);
routeAfbeelding.replaceWith(routeSvg);   // zonder JavaScript blijft de afbeelding staan

/* Een zachte S-bocht tussen twee punten (dezelfde vorm als in Figma) */
function bocht(van, naar) {
    const h = (naar.x - van.x) / 2;
    return ` C${van.x + h} ${van.y} ${naar.x - h} ${naar.y} ${naar.x} ${naar.y}`;
}

function tekenRoute() {
    const breedte = baan.offsetWidth;
    routeSvg.setAttribute('width', breedte);
    routeSvg.setAttribute('height', 38);
    routeSvg.setAttribute('viewBox', `0 0 ${breedte} 38`);

    /* Elk punt ligt midden op een stip: boven de route y=1, eronder y=37 */
    const punten = tlItems.map((item) => ({
        x: item.offsetLeft + item.offsetWidth / 2,
        y: item.classList.contains('tl-item--boven') ? 1 : 37,
    }));

    let van = { x: 0, y: 19 };
    let d = 'M0 19';
    let dVoortgang = '';

    punten.forEach((punt, i) => {
        d += bocht(van, punt);
        van = punt;
        if (tlItems[i].classList.contains('is-open')) dVoortgang = d;
    });
    d += bocht(van, { x: breedte, y: 19 });

    routeBasis.setAttribute('d', d);
    routeVoortgang.setAttribute('d', dVoortgang);
}

/* De route-lijn tot aan de open kaart verschijnt zacht */
function toonVoortgang(zichtbaar) {
    routeVoortgang.style.opacity = zichtbaar ? '1' : '0';
}

/* De tijdlijn schuift niet mee. In plaats daarvan kiest de kaart een richting waarin hij in beeld past:
   naar rechts (standaard), anders naar links, anders naar beide kanten. */
function kiesRichting(item, x) {
    const marge = FADE;
    const breedte = scrollVenster.clientWidth;

    let links = 0;
    if (x + 940 > breedte - marge) {
        links = x + 420 - 940 >= marge ? -520 : -260;
    }
    item.style.setProperty('--open-links', `${links}px`);
}

/* Ligt de kaart (deels) buiten beeld? Dan schuift de pagina zacht een stukje mee,
   en geeft deze functie terug hoeveel de kaart daardoor op het scherm verschuift. */
function haalKaartInBeeld(item) {
    const marge = FADE;
    const venster = scrollVenster.getBoundingClientRect();
    const x = item.getBoundingClientRect().left - venster.left;   // linkerkant van de dichte kaart in het venster
    const breedte = scrollVenster.clientWidth;

    let verschil = 0;
    if (x < marge) verschil = x - marge;
    else if (x + 420 > breedte - marge) verschil = x + 420 - (breedte - marge);
    if (verschil === 0 || schuifAfstand === 0) return x;

    /* De tijdlijn kan alleen schuiven zolang het blok vastgepind staat */
    const pinStart = tijdlijnSectie.getBoundingClientRect().top + window.scrollY - stickyTop;
    const doel = Math.min(pinStart + schuifAfstand, Math.max(pinStart, window.scrollY + verschil));
    scrollNaar(doel);
    return x - (doel - window.scrollY);
}


/* Meet hoe hoog de open kaart wordt (door de inhoud), zonder dat je het ziet.
   De kaart wordt even open gezet zonder animatie, gemeten, en weer dichtgezet. */
function meetOpenHoogte(item) {
    const kaart = item.querySelector('.tl-kaart');
    const open = item.querySelector('.tl-kaart__open');

    item.classList.add('is-meten', 'is-open');
    open.hidden = false;
    const hoogte = kaart.offsetHeight;

    item.classList.remove('is-open');
    open.hidden = true;
    void kaart.offsetHeight;              // eerst de dichte stand toepassen
    item.classList.remove('is-meten');    // dan pas de animaties weer aanzetten
    void kaart.offsetHeight;

    item.style.setProperty('--open-hoogte', `${hoogte}px`);
}

/* De hoogte van de dichte kaarten vastleggen, zodat ze soepel naar de open hoogte kunnen groeien */
function meetDichteHoogtes() {
    tlItems.forEach((item) => {
        if (item.classList.contains('is-open')) return;
        const kaart = item.querySelector('.tl-kaart');
        item.style.removeProperty('--dicht-hoogte');
        item.style.setProperty('--dicht-hoogte', `${kaart.offsetHeight}px`);
    });
}

document.fonts.ready.then(meetDichteHoogtes);   // pas meten als de lettertypes geladen zijn

let openKaart = null;

let geopendOp = 0;

function kiesKaart(index) {
    openKaart = index;
    if (index !== null) geopendOp = performance.now();

    if (index !== null && !tlItems[index].classList.contains('is-open')) {
        meetOpenHoogte(tlItems[index]);
    }
    if (index !== null) kiesRichting(tlItems[index], haalKaartInBeeld(tlItems[index]));

    tlItems.forEach((item, i) => {
        const aan = i === index;
        item.classList.toggle('is-open', aan);
        item.querySelector('.tl-kaart__knop').setAttribute('aria-expanded', aan);
        item.querySelector('.tl-kaart__open').hidden = !aan;
    });
    baan.classList.toggle('heeft-open', index !== null);

    tekenRoute();
    toonVoortgang(index !== null);
}

tlItems.forEach((item, i) => {
    item.querySelector('.tl-kaart__knop').addEventListener('click', () => {
        kiesKaart(openKaart === i ? null : i);
    });
});

document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && openKaart !== null) kiesKaart(null);
});

/* Klik naast de open kaart (waar dan ook op het scherm) om hem te sluiten */
document.addEventListener('click', (e) => {
    if (openKaart === null) return;
    if (e.target.closest('.tl-item.is-open .tl-kaart')) return;   // alleen de kaart zelf telt, niet het lege vlak van het tijdlijn-item eromheen
    kiesKaart(null);
});

tekenRoute();
window.addEventListener('resize', tekenRoute);


/* ==========================================================
   Scroll-tijdlijn: omlaag scrollen = horizontaal door de tijdlijn.
   De sectie is zo hoog als het blok + de afstand die de tijdlijn kan schuiven.
   Het blok blijft met position: sticky staan; de scrollpositie op de pagina bepaalt hoever de tijdlijn opgeschoven is.
   Alles blijft gewoon normaal scrollen (muis, trackpad, toetsenbord, scrollbalk).
   ========================================================== */
const tijdlijnSectie = document.querySelector('.tijdlijn');
const tijdlijnInhoud = document.querySelector('.tijdlijn__inhoud');

const MENU_ONDERKANT = 108;   // px: de titel "Ervaring" blijft hieronder, zodat het vaste menu hem niet bedekt

let schuifAfstand = 0;   // hoeveel pixels de tijdlijn horizontaal kan schuiven
let stickyTop = 0;       // waar het blok vastgepind staat (gecentreerd in het scherm)

function zetTijdlijnMaten() {
    const hoogte = tijdlijnInhoud.offsetHeight;
    // gecentreerd in het scherm, maar nooit hoger dan onder het vaste menu (menu: 40px van boven + 53px hoog + schaduw)
    stickyTop = Math.max((window.innerHeight - hoogte) / 2, MENU_ONDERKANT);
    schuifAfstand = Math.max(0, baan.offsetWidth - scrollVenster.clientWidth);

    tijdlijnInhoud.style.top = `${stickyTop}px`;
    tijdlijnSectie.style.height = `${hoogte + schuifAfstand}px`;
    schuifTijdlijn();
}

function schuifTijdlijn() {
    if (schuifAfstand === 0) return;
    const voortgang = (stickyTop - tijdlijnSectie.getBoundingClientRect().top) / schuifAfstand;
    const x = Math.min(1, Math.max(0, voortgang)) * schuifAfstand;
    scrollVenster.style.setProperty('--fade-l', `${Math.min(FADE, x)}px`);
    scrollVenster.style.setProperty('--fade-r', `${Math.min(FADE, schuifAfstand - x)}px`);
    baan.style.transform = `translate3d(${-x}px, 0, 0)`;   // een transform kan ook tussen hele pixels in: soepeler dan scrollLeft
}

/* Scrol je weg van een open kaartje (omhoog, omlaag of verder door de tijdlijn), dan klapt het vanzelf dicht */
function sluitAlsWeggescrold() {
    if (openKaart === null) return;
    if (performance.now() - geopendOp < 900) return;   // even wachten: bij het openen schuift de pagina zelf soms mee

    const kaart = tlItems[openKaart].querySelector('.tl-kaart').getBoundingClientRect();
    const venster = scrollVenster.getBoundingClientRect();
    const zichtbaarX = Math.min(kaart.right, venster.right) - Math.max(kaart.left, venster.left);
    const zichtbaarY = Math.min(kaart.bottom, window.innerHeight) - Math.max(kaart.top, 0);

    if (zichtbaarX < kaart.width * 0.35 || zichtbaarY < kaart.height * 0.35) kiesKaart(null);
}

let wachtOpFrame = false;
window.addEventListener('scroll', () => {
    if (wachtOpFrame) return;
    wachtOpFrame = true;
    requestAnimationFrame(() => {
        schuifTijdlijn();
        sluitAlsWeggescrold();
        wachtOpFrame = false;
    });
}, { passive: true });

window.addEventListener('resize', zetTijdlijnMaten);
document.fonts.ready.then(zetTijdlijnMaten);
zetTijdlijnMaten();

/* Met het toetsenbord (Tab) naar een kaart die buiten beeld staat: de pagina schuift zacht mee */
scrollVenster.addEventListener('focusin', (e) => {
    if (!e.target.matches(':focus-visible')) return;   // bij een muisklik regelt kiesKaart dit
    const item = e.target.closest('.tl-item');
    if (!item || schuifAfstand === 0) return;

    const venster = scrollVenster.getBoundingClientRect();
    const kaart = item.getBoundingClientRect();
    if (kaart.left >= venster.left && kaart.right <= venster.right) return;   // staat al in beeld

    const gewenst = Math.min(schuifAfstand, Math.max(0, item.offsetLeft - (scrollVenster.clientWidth - 420) / 2));
    const sectieTop = tijdlijnSectie.getBoundingClientRect().top + window.scrollY;
    scrollNaar(sectieTop - stickyTop + gewenst);
});


/* ==========================================================
   Soepel scrollen over de hele pagina.
   Het muiswiel scrolt normaal in grote stappen. Hier wordt de pagina in plaats daarvan zacht
   naar de plek toe geschoven waar je naartoe scrolt (met "uitrollen").
   Touch, toetsenbord en scrollbalk blijven gewoon native werken.
   ========================================================== */
const GLADHEID = 130;   // milliseconden: hoger = zachter en trager "uitrollen", lager = directer

const wilMinderBeweging = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

let scrollDoel = window.scrollY;
let scrollHuidig = window.scrollY;
let laatstGezet = window.scrollY;
let scrollLoopt = false;
let vorigeTijd = 0;

const maxScroll = () => document.documentElement.scrollHeight - window.innerHeight;
const begrens = (y) => Math.min(maxScroll(), Math.max(0, y));

function scrollFrame(nu) {
    const dt = Math.min(64, nu - vorigeTijd);   // tijd sinds het vorige beeld (begrensd na een pauze)
    vorigeTijd = nu;

    /* Onafhankelijk van de framerate: elke GLADHEID ms leg je ~63% van de resterende afstand af */
    scrollHuidig += (scrollDoel - scrollHuidig) * (1 - Math.exp(-dt / GLADHEID));
    if (Math.abs(scrollDoel - scrollHuidig) < 0.3) scrollHuidig = scrollDoel;

    window.scrollTo({ top: scrollHuidig, behavior: 'instant' });
    laatstGezet = window.scrollY;
    schuifTijdlijn();                           // in hetzelfde beeld bijwerken, zodat er geen vertraging zit

    if (scrollHuidig !== scrollDoel) {
        requestAnimationFrame(scrollFrame);
    } else {
        scrollLoopt = false;
    }
}

/* Scrol zacht naar een plek op de pagina (met "uitrollen") */
function scrollNaar(y) {
    if (wilMinderBeweging) {
        window.scrollTo({ top: y, behavior: 'smooth' });
        return;
    }
    scrollDoel = begrens(y);
    startScroll();
}

function startScroll() {
    if (scrollLoopt) return;
    scrollLoopt = true;
    vorigeTijd = performance.now();
    requestAnimationFrame(scrollFrame);
}

if (!wilMinderBeweging) {
    window.addEventListener('wheel', (e) => {
        if (e.ctrlKey || e.metaKey) return;                     // zoomen laten we met rust
        if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) return;    // horizontaal vegen laten we met rust

        e.preventDefault();
        const stap = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaMode === 2 ? e.deltaY * window.innerHeight : e.deltaY;
        scrollDoel = begrens(scrollDoel + stap);
        startScroll();
    }, { passive: false });

    /* Scrolt de pagina op een andere manier (toetsenbord, scrollbalk, link)? Dan hier mee synchroniseren */
    window.addEventListener('scroll', () => {
        if (Math.abs(window.scrollY - laatstGezet) > 1.5) {
            scrollDoel = scrollHuidig = laatstGezet = window.scrollY;
        }
    }, { passive: true });

    /* Links naar een plek op de pagina (#werk, #contact...) schuiven ook zacht */
    document.addEventListener('click', (e) => {
        const link = e.target.closest('a[href^="#"]');
        if (!link || link.getAttribute('href') === '#') return;
        const bestemming = document.querySelector(link.getAttribute('href'));
        if (!bestemming) return;

        e.preventDefault();
        scrollDoel = begrens(bestemming.getBoundingClientRect().top + window.scrollY);
        startScroll();
        history.pushState(null, '', link.getAttribute('href'));
    });
}
