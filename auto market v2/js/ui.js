(function () {
  const AM = (window.AM = window.AM || {});

  function money(value) {
    return Number(value).toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
  }

  AM.UI = function () {
    const $ = (id) => document.getElementById(id);

    const hud = $('hud');
    const intro = $('intro');
    const pause = $('pause');
    const info = $('info');
    const receipt = $('receipt');
    const objective = $('objective');
    const objStep = $('obj-step');
    const objTitle = $('obj-title');
    const objText = $('obj-text');
    const objDots = $('obj-dots');
    const prompt = $('prompt');
    const promptText = $('prompt-text');
    const toast = $('toast');
    const cart = $('cart');
    const cartItems = $('cart-items');
    const cartCount = $('cart-count');
    const cartTotal = $('cart-total');
    const mBag = $('m-bag');
    const mBagCount = $('m-bag-count');
    const mBagTotal = $('m-bag-total');
    const coSteps = Array.prototype.slice.call(document.querySelectorAll('#checkout .co-step'));
    const coStatus = $('checkout-status');
    const CO_ORDER = { bag: 0, read: 1, approve: 2, exit: 3 };

    let toastTimer = null;
    let lastPrompt = null;
    let dotsBuilt = 0;

    const api = {
      onRemove: null,
      showHud() {
        hud.classList.remove('hidden');
        objective.classList.remove('hidden');
      },
      hideIntro() {
        intro.classList.add('hidden');
      },
      setObjective(step, total, title, text) {
        objective.classList.remove('hidden');
        objStep.textContent = 'Etapa ' + step + ' de ' + total;
        objTitle.textContent = title;
        objText.textContent = text;
        if (dotsBuilt !== total) {
          objDots.innerHTML = '';
          for (let i = 0; i < total; i++) objDots.appendChild(document.createElement('i'));
          dotsBuilt = total;
        }
        const dots = objDots.children;
        for (let i = 0; i < dots.length; i++) dots[i].classList.toggle('on', i < step);
      },
      showPrompt(text) {
        if (text === lastPrompt) return;
        lastPrompt = text;
        if (text) {
          promptText.textContent = text;
          prompt.classList.remove('hidden');
        } else {
          prompt.classList.add('hidden');
        }
      },
      toast(message, duration) {
        toast.textContent = message;
        toast.classList.add('show');
        if (toastTimer) clearTimeout(toastTimer);
        toastTimer = setTimeout(() => toast.classList.remove('show'), duration || 2600);
      },
      cart(items, total, visible, pulse) {
        cartItems.innerHTML = '';
        let units = 0;
        items.forEach((item) => {
          const qty = item.qty || 1;
          units += qty;
          const li = document.createElement('li');
          const name = document.createElement('span');
          name.className = 'ci-name';
          name.textContent = (qty > 1 ? '×' + qty + ' ' : '') + item.name;
          const price = document.createElement('span');
          price.className = 'ci-price';
          price.textContent = money(item.price * qty);
          li.appendChild(name);
          li.appendChild(price);
          if (item.id) {
            const del = document.createElement('button');
            del.type = 'button';
            del.className = 'ci-del';
            del.setAttribute('data-id', item.id);
            del.setAttribute('aria-label', 'Remover uma unidade de ' + item.name);
            del.textContent = '\u2212';
            li.appendChild(del);
          }
          cartItems.appendChild(li);
        });
        cartCount.textContent = units + (units === 1 ? ' item' : ' itens');
        cartTotal.textContent = money(total);
        if (mBagCount) mBagCount.textContent = units + (units === 1 ? ' item' : ' itens');
        if (mBagTotal) mBagTotal.textContent = money(total);
        if (mBag) mBag.classList.toggle('has-items', units > 0);
        if (visible !== undefined) cart.classList.toggle('hidden', !visible);
        if (pulse) {
          cart.classList.remove('pulse');
          void cart.offsetWidth;
          cart.classList.add('pulse');
          if (mBag) {
            mBag.classList.remove('pulse');
            void mBag.offsetWidth;
            mBag.classList.add('pulse');
          }
        }
      },
      checkout(stage, text) {
        const idx = CO_ORDER[stage] === undefined ? 0 : CO_ORDER[stage];
        coSteps.forEach((el, i) => {
          el.classList.toggle('done', i < idx);
          el.classList.toggle('on', i === idx);
        });
        if (text !== undefined) coStatus.textContent = text;
      },
      showPause(visible) {
        pause.classList.toggle('hidden', !visible);
      },
      showInfo(visible) {
        info.classList.toggle('hidden', !visible);
      },
      showReceipt(data) {
        const list = $('receipt-items');
        list.innerHTML = '';
        data.items.forEach((item) => {
          const qty = item.qty || 1;
          const li = document.createElement('li');
          const name = document.createElement('span');
          name.textContent = (qty > 1 ? '×' + qty + ' ' : '') + item.name;
          const price = document.createElement('span');
          price.textContent = money(item.price * qty);
          li.appendChild(name);
          li.appendChild(price);
          list.appendChild(li);
        });
        $('receipt-total').textContent = money(data.total);

        const minutes = Math.floor(data.seconds / 60);
        const seconds = data.seconds % 60;
        const timeText = minutes > 0 ? minutes + ' min ' + seconds + ' s' : seconds + ' s';
        $('receipt-time').textContent = 'Tempo no mercado: ' + timeText;

        receipt.classList.remove('hidden');
        api.showPrompt(null);
      },
      hideReceipt() {
        receipt.classList.add('hidden');
      },
      hideHud() {
        hud.classList.add('hidden');
      },
      setPlaying(isPlaying) {
        document.body.classList.toggle('playing', isPlaying);
      },
    };

    cartItems.addEventListener('click', (e) => {
      const btn = e.target && e.target.closest ? e.target.closest('button.ci-del') : null;
      if (!btn) return;
      e.preventDefault();
      if (api.onRemove) api.onRemove(btn.getAttribute('data-id'));
    });

    return api;
  };
})();
