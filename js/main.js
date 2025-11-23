document.addEventListener('DOMContentLoaded', function () {
  // =============================
  // Конфигурация
  // =============================
  const TEST_MODE = true; // ← поменяй на false для боевой версии

  // =============================
  // ГЛОБАЛЬНЫЙ ФЛАГ отправки формы
  // =============================
  let isSubmitting = false;

  // =============================
  // Кастомный алерт (уведомление поверх всего)
  // =============================
  function showAlert(message) {
    const alertEl = document.getElementById('custom-alert');
    const messageEl = document.getElementById('alert-message');

    if (!alertEl || !messageEl) return Promise.resolve();

    messageEl.textContent = message;
    alertEl.classList.remove('hidden');
    alertEl.classList.add('show');

    return new Promise((resolve) => {
      const closeAlert = () => {
        alertEl.classList.remove('show');
        setTimeout(() => alertEl.classList.add('hidden'), 300);
        resolve();
      };

      document.getElementById('alert-close')?.addEventListener('click', closeAlert, { once: true });
      alertEl.addEventListener('click', (e) => {
        if (e.target === alertEl) closeAlert();
      }, { once: true });
    });
  }

  // =============================
  // Оверлей ошибки — НЕ ИСПОЛЬЗУЕТСЯ (можно удалить позже)
  // =============================
  function showModalErrorOverlay(message) {
    const overlay = document.getElementById('modal-error-overlay');
    if (overlay) {
      overlay.textContent = message;
      overlay.classList.add('show');
    }
  }

  function hideModalErrorOverlay() {
    const overlay = document.getElementById('modal-error-overlay');
    if (overlay) {
      overlay.classList.remove('show');
      overlay.textContent = '';
    }
  }

  // =============================
  // Вспомогательные функции
  // =============================
  function showError(id, message) {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = message;
      el.classList.add('show');
    }
  }

  function clearErrors() {
    document.querySelectorAll('.input-error').forEach(el => {
      el.classList.remove('show');
      el.textContent = '';
    });
    document.querySelectorAll('.is-invalid').forEach(el => {
      el.classList.remove('is-invalid');
    });
    hideModalErrorOverlay();
  }

  function resetSubmitButton() {
    const btn = document.getElementById('payment-btn');
    if (btn) {
      btn.disabled = false;
      btn.textContent = 'Перейти к оплате';
    }
  }

  // =============================
  // Управление модальным окном
  // =============================
  function openModal() {
    clearErrors();
    resetSubmitButton();
    document.getElementById('payment-modal')?.classList.add('show');
  }

  function closeModal() {
    clearErrors();
    resetSubmitButton();
    isSubmitting = false;
    const modal = document.getElementById('payment-modal');
    if (modal) {
      modal.classList.remove('show');
    }
  }

  // Прокрутка к CTA-секции при клике на кнопку в шапке
  document.getElementById('download-btn')?.addEventListener('click', (e) => {
    e.preventDefault();
    const ctaSection = document.querySelector('.cta');
    if (ctaSection) {
      ctaSection.scrollIntoView({ behavior: 'smooth' });
      const ctaButton = document.getElementById('open-modal-btn');
      if (ctaButton) {
        ctaButton.style.boxShadow = '0 0 0 3px rgba(67, 97, 238, 0.3)';
        setTimeout(() => {
          ctaButton.style.boxShadow = '';
        }, 1000);
      }
    }
  });

  document.getElementById('open-modal-btn')?.addEventListener('click', (e) => {
    e.preventDefault();
    openModal();
  });

  // Закрытие по крестику или оверлею
  document.querySelectorAll('[data-close]').forEach(el => {
    el.addEventListener('click', closeModal);
  });

  // =============================
  // Обработка формы
  // =============================
  const form = document.getElementById('payment-form');
  if (!form) return;

  form.addEventListener('submit', async (e) => {
    e.preventDefault();

    if (isSubmitting) return;
    isSubmitting = true;
    clearErrors();

    const emailInput = document.getElementById('email-input');
    const consentCheckbox = document.getElementById('consent');
    const email = emailInput?.value.trim();
    const consent = consentCheckbox?.checked;

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    let hasError = false;

    if (!email) {
      showError('email-error', 'Пожалуйста, введите ваш email!');
      emailInput?.classList.add('is-invalid');
      emailInput?.focus();
      hasError = true;
    } else if (!emailRegex.test(email)) {
      showError('email-error', 'Email должен быть в формате example@mail.ru');
      emailInput?.classList.add('is-invalid');
      emailInput?.focus();
      hasError = true;
    }

    if (!consent) {
      showError('consent-error', 'Обязательно дайте согласие на обработку данных');
      consentCheckbox?.closest('.pdn-checkbox')?.classList.add('is-invalid');
      hasError = true;
    }

    if (hasError) {
      isSubmitting = false;
      return;
    }

    const submitBtn = document.getElementById('payment-btn');
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = TEST_MODE ? 'Отправляем...' : 'Создаём платёж...';
    }

    try {
      if (TEST_MODE) {
        const response = await fetch('/api/submit-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });

        const result = await response.json();
        if (response.ok) {
          await showAlert('✅ \nЧек-лист отправлен на твой email. \nПроверь «Входящие» и «Спам».');
          form.reset();
          closeModal();
        } else {
          const errorMessage = result.error || 'Не удалось отправить письмо. Попробуй другой email.';
          showError('email-error', errorMessage);
          emailInput?.classList.add('is-invalid');
          emailInput?.focus();
        }
      } else {
        const response = await fetch('/api/create-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });

        const paymentData = await response.json();
        if (!response.ok) {
          throw new Error(paymentData.error || 'Не удалось создать платёж');
        }

        const checkout = new window.YooKassaCheckoutWidget({
          confirmation_token: paymentData.confirmationToken,
          return_url: window.location.origin + '/success.html',
          error_callback: async (error) => {
            await showAlert('❌ Ошибка оплаты. Попробуй позже.');
            console.error('YooKassa error:', error);
            closeModal();
          },
          success_callback: () => {
            closeModal();
          }
        });
        checkout.render('payment-modal');
      }
    } catch (error) {
      console.error('Ошибка:', error);
      showError('email-error', 'Не удалось подключиться к серверу. Проверь интернет и попробуй снова.');
      emailInput?.classList.add('is-invalid');
      emailInput?.focus();
    } finally {
      isSubmitting = false;
      resetSubmitButton();
    }
  });

  // Аккордеон и анимации
  document.querySelectorAll('.accordion-header').forEach(header => {
    header.addEventListener('click', () => {
      const item = header.closest('.accordion-item');
      item.classList.toggle('active');
    });
  });

  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('appear');
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));
});