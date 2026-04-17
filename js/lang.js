function applyLanguage(lang) {
    const elements = document.querySelectorAll('[data-en][data-ar]');
    elements.forEach(el => {
        el.innerHTML = el.getAttribute(`data-${lang}`);
    });
    
    // Update button text
    const langBtn = document.getElementById('btn-lang');
    if (langBtn) {
        if (lang === 'en') {
            langBtn.innerText = 'العربية';
            langBtn.classList.remove('ar-active');
        } else {
            langBtn.innerText = 'English';
            langBtn.classList.add('ar-active');
        }
    }
}

function toggleLanguage() {
    let currentLang = localStorage.getItem('intelliband_lang') || 'en';
    let newLang = currentLang === 'en' ? 'ar' : 'en';
    localStorage.setItem('intelliband_lang', newLang);
    applyLanguage(newLang);
}

document.addEventListener('DOMContentLoaded', () => {
    let savedLang = localStorage.getItem('intelliband_lang') || 'en';
    applyLanguage(savedLang);
    
    const langBtn = document.getElementById('btn-lang');
    if (langBtn) {
        langBtn.addEventListener('click', toggleLanguage);
    }
});
