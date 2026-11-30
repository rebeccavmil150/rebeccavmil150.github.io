/* ==========================================================
   Projectpagina's: elementen met data-onthul schuiven zacht omhoog en faden in zodra ze in beeld komen.
   Zonder JavaScript of met "beweging verminderen" is alles meteen zichtbaar.
   ========================================================== */
const minderBeweging = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const onthulElementen = document.querySelectorAll('[data-onthul]');

if (!minderBeweging && 'IntersectionObserver' in window) {
    const waarnemer = new IntersectionObserver((items) => {
        items.forEach((item) => {
            if (!item.isIntersecting) return;
            item.target.classList.add('is-zichtbaar');
            waarnemer.unobserve(item.target);
        });
    }, { rootMargin: '0px 0px -8% 0px', threshold: 0.12 });

    onthulElementen.forEach((el, i) => {
        el.classList.add('onthul-start');
        // kaarten naast elkaar komen na elkaar binnen
        el.style.setProperty('--vertraging', `${(i % 3) * 0.1}s`);
        waarnemer.observe(el);
    });
}
