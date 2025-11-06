// Кастомный алерт
  function showAlert(message) {
    const alertEl = document.getElementById('custom-alert');
    const messageEl = document.getElementById('alert-message');
    
    messageEl.textContent = message;
    alertEl.classList.remove('hidden');
    alertEl.classList.add('show');
    
    return new Promise((resolve) => {
      document.getElementById('alert-close').onclick = () => {
        alertEl.classList.remove('show');
        setTimeout(() => alertEl.classList.add('hidden'), 300);
        resolve();
      };
      
      alertEl.onclick = (e) => {
        if (e.target === alertEl) {
          alertEl.classList.remove('show');
          setTimeout(() => alertEl.classList.add('hidden'), 300);
          resolve();
        }
      };
    });
  }

  // =============================
  // Аккордеон: раскрытие/скрытие блоков
  // =============================
  document.addEventListener('DOMContentLoaded', function() {
    document.querySelectorAll('.accordion-header').forEach(header => {
      header.addEventListener('click', () => {
        const item = header.closest('.accordion-item');
        item.classList.toggle('active');
      });
    });
  });

  // Определяем, какой эндпоинт использовать
  const IS_TEST_MODE = true; // ← поменяй на false, когда включишь боевой режим

  document.getElementById('payment-btn')?.addEventListener('click', async function() {
    const email = document.getElementById('email-input')?.value.trim();
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!email) {
      await showAlert('Пожалуйста, введите ваш email!');
      return;
    }
    if (!emailRegex.test(email)) {
      await showAlert('Введите корректный email');
      return;
    }

    this.disabled = true;
    this.textContent = IS_TEST_MODE ? 'Отправляем...' : 'Создаём платёж...';

    try {
      if (IS_TEST_MODE) {
        // ТЕСТОВЫЙ РЕЖИМ: сразу отправляем
        const response = await fetch('/api/submit-email', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });

        const result = await response.json();
        if (response.ok) {
          await showAlert('Чек-лист отправлен на ваш email!\nПроверьте папку "Входящие" и "Спам".');
          document.getElementById('email-input').value = '';
        } else {
          await showAlert('Ошибка: ' + (result.error || 'Неизвестно'));
        }
      } else {
        // БОЕВОЙ РЕЖИМ: создаём платёж
        const response = await fetch('/api/create-payment', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email }),
        });

        const paymentData = await response.json();
        if (!response.ok) throw new Error(paymentData.error || 'Ошибка сервера');

        // Инициализация виджета YooKassa
        const checkout = new window.YooKassaCheckoutWidget({
          confirmation_token: paymentData.confirmationToken,
          return_url: window.location.origin + '/success.html',
          error_callback: (error) => {
            showAlert('Ошибка оплаты. Попробуйте позже.');
            console.error('YooKassa error:', error);
          },
          success_callback: () => {
            // Успех обрабатывается на бэкенде через вебхук
          }
        });
        checkout.render('payment-section');
      }
    } catch (error) {
      console.error('Ошибка:', error);
      showAlert('Произошла ошибка. Попробуйте позже.');
    } finally {
      this.disabled = false;
      this.textContent = IS_TEST_MODE 
        ? 'Получить чек-лист бесплатно' 
        : 'Оплатить 2399 ₽ и получить чек-лист';
    }
  });

  // Скролл к форме
  document.getElementById('download-btn')?.addEventListener('click', (e) => {
    e.preventDefault();
    document.querySelector('.cta').scrollIntoView({ behavior: 'smooth' });
  });

  // Анимации
  const observer = new IntersectionObserver((entries) => {
    entries.forEach(entry => {
      if (entry.isIntersecting) entry.target.classList.add('appear');
    });
  }, { threshold: 0.1 });
  document.querySelectorAll('.fade-in').forEach(el => observer.observe(el));
  
  
  
