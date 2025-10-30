// Simulação de envio do formulário
document.addEventListener('DOMContentLoaded', () => {
  // só adiciona handler do form se existir (evita erros)
  const signupForm = document.getElementById('signupForm');
  if (signupForm) {
    signupForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const emailInput = document.getElementById('email');
      const successMessage = document.getElementById('successMessage');
      if (emailInput && emailInput.value) {
        successMessage && (successMessage.textContent = `Obrigado! ${emailInput.value} foi cadastrado com sucesso.`);
        emailInput.value = '';
      }
    });
  }

  // toggle genérico (opcional)
  document.addEventListener('click', (e) => {
    if (e.target.matches('[data-toggle]')) {
      const id = e.target.getAttribute('data-toggle');
      document.getElementById(id)?.classList.toggle('hidden');
    }
  });

  // animação de entrada para depoimentos (IntersectionObserver)
  (function () {
    const items = Array.from(document.querySelectorAll('.testimonial'));
    if (!items.length) return;

    const onIntersect = (entries, obs) => {
      entries.forEach(entry => {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          obs.unobserve(entry.target);
        }
      });
    };

    if ('IntersectionObserver' in window) {
      const io = new IntersectionObserver(onIntersect, { threshold: 0.15 });
      items.forEach(i => io.observe(i));
    } else {
      // fallback simples
      items.forEach((el, idx) => setTimeout(() => el.classList.add('visible'), idx * 90));
    }
  })();

  // --- carregamento de notícias da NewsAPI para múltiplas queries ---
  async function loadNews() {
    const apiKey = '692c9c1bd39644d98b4fb102824ae9a8'; // sua chave

    // categorias definidas como objetos (substituído: usar objeto fornecido para marketing)
    const categorias = [
      { id: 'marketing', termo: 'marketing digital' },   // <-- seu objeto
      { id: 'ciencia', termo: 'ciência de dados' },
      { id: 'ml', termo: 'machine learning' }
    ];

    for (const cat of categorias) {
      const q = cat.termo;
      const url = `https://newsapi.org/v2/everything?q=${encodeURIComponent(q)}&language=pt&apiKey=${apiKey}`;
      try {
        const res = await fetch(url);
        if (!res.ok) {
          console.error(`Erro HTTP para "${q}":`, res.status);
          continue;
        }
        const data = await res.json();
        const articles = data.articles || [];

        // usa cat.id como identificador de seção (mais seguro/limpo)
        const secId = 'news-' + (cat.id || q.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\s+/g, '-').replace(/[^\w-]/g, ''));
        let newsSection = document.getElementById(secId);
        if (!newsSection) {
          newsSection = document.createElement('section');
          newsSection.id = secId;
          newsSection.className = 'news container';
          newsSection.innerHTML = `<h2>Últimas sobre: ${q}</h2><div class="news-list"></div>`;
          const header = document.querySelector('header');
          header?.insertAdjacentElement('afterend', newsSection);
        }

        const list = newsSection.querySelector('.news-list');
        list.innerHTML = '';

        // renderiza até 6 artigos por query
        articles.slice(0, 6).forEach(a => {
          const safeTitle = (a.title || '').replace(/"/g, '&quot;');
          const sourceName = a.source?.name || 'Fonte';
          const published = a.publishedAt ? new Date(a.publishedAt).toLocaleDateString('pt-BR') : '';
          // tentar conteúdo mais extenso (preferir content, cair para description)
          const fullText = ((a.content && a.content.replace(/\[\+\d+ chars\]/, '')) || a.description || '').trim();
          // preview curto para exibir inicialmente
          const preview = fullText.length > 300 ? fullText.slice(0, 300).trim() + '…' : fullText;

          // imagem ou fallback por categoria (se definido)
          const imgUrl = a.urlToImage || (typeof defaultImages !== 'undefined' ? (defaultImages[ (cat.id||'').toLowerCase() ] || defaultImages.default) : '');
          const imgHtml = imgUrl
            ? `<img class="news-thumb" src="${imgUrl}" loading="lazy" alt="${safeTitle}">`
            : `<div class="news-thumb placeholder" role="img" aria-label="${sourceName}">${(sourceName.split(' ')[0] || 'News')}</div>`;

          const card = document.createElement('article');
          card.className = 'news-card';
          card.innerHTML = `
            ${imgHtml}
            <div class="news-body">
              <h3 class="news-title"><a href="${a.url}" target="_blank" rel="noopener noreferrer">${a.title}</a></h3>
              <p class="news-desc" data-full="${escapeHTML(fullText)}">${escapeHTML(preview)}</p>
              <div class="news-meta">
                <small class="news-source">${escapeHTML(sourceName)}</small>
                <small class="news-date">${published}</small>
              </div>
              <div class="news-actions">
                <a class="btn-read" href="${a.url}" target="_blank" rel="noopener noreferrer">Leia</a>
                ${fullText.length > 300 ? `<button class="read-toggle" type="button">Ver mais</button>` : ''}
              </div>
            </div>
          `;
          list.appendChild(card);

          // adicionar handler toggle "Ver mais" para expandir descrição
          const toggleBtn = card.querySelector('.read-toggle');
          if (toggleBtn) {
            const descEl = card.querySelector('.news-desc');
            toggleBtn.addEventListener('click', () => {
              const expanded = descEl.classList.toggle('expanded');
              if (expanded) {
                descEl.textContent = descEl.dataset.full;
                toggleBtn.textContent = 'Ver menos';
              } else {
                descEl.textContent = preview;
                toggleBtn.textContent = 'Ver mais';
              }
            });
          }
        });
      } catch (err) {
        console.error(`Erro ao carregar notícias para "${q}":`, err);
      }
    }
  }

  // chamada inicial e controle de timestamp
  async function refreshAll() {
    await loadNews();
    updateTimestamp();
  }

  function updateTimestamp() {
    const now = new Date();
    let stamp = document.getElementById('lastUpdated');
    if (!stamp) {
      stamp = document.createElement('div');
      stamp.id = 'lastUpdated';
      stamp.style.margin = '0.6rem 0 0';
      stamp.style.fontSize = '0.9rem';
      stamp.style.color = '#6b7280';
      document.getElementById('noticias')?.prepend(stamp);
    }
    stamp.textContent = `Última atualização: ${now.toLocaleString()}`;
  }

  // chamada inicial
  refreshAll();

  // atualizar a cada 1 hora
  const HOUR_MS = 60 * 60 * 1000;
  let newsInterval = setInterval(async () => {
    console.log('Atualizando notícias...', new Date().toLocaleString());
    await refreshAll();
  }, HOUR_MS);

  // pausa o intervalo quando a aba não está visível e retoma ao voltar
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      clearInterval(newsInterval);
      newsInterval = null;
    } else {
      // recarrega imediatamente e recria o intervalo
      refreshAll().then(() => {
        if (!newsInterval) {
          newsInterval = setInterval(async () => {
            await refreshAll();
          }, HOUR_MS);
        }
      });
    }
  });
});

// utilitário simples para escapar HTML em atributos
function escapeHTML(str){
  if(!str) return '';
  return str.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
}
