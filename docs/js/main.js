// 导航栏滚动效果
const navbar = document.querySelector('.navbar');
let lastScrollY = 0;

window.addEventListener('scroll', () => {
  const scrollY = window.scrollY;
  
  if (scrollY > 50) {
    navbar.classList.add('scrolled');
  } else {
    navbar.classList.remove('scrolled');
  }
  
  lastScrollY = scrollY;
});

// 平滑滚动到锚点
document.querySelectorAll('a[href^="#"]').forEach(anchor => {
  anchor.addEventListener('click', function(e) {
    const targetId = this.getAttribute('href');
    if (targetId === '#') return;
    
    const targetElement = document.querySelector(targetId);
    if (targetElement) {
      e.preventDefault();
      
      const navHeight = navbar.offsetHeight;
      const targetPosition = targetElement.offsetTop - navHeight + 1;
      
      window.scrollTo({
        top: targetPosition,
        behavior: 'smooth'
      });
    }
  });
});

// 滚动动画 - 元素进入视口时淡入
const observerOptions = {
  threshold: 0.1,
  rootMargin: '0px 0px -50px 0px'
};

const observer = new IntersectionObserver((entries) => {
  entries.forEach(entry => {
    if (entry.isIntersecting) {
      entry.target.style.opacity = '1';
      entry.target.style.transform = 'translateY(0)';
    }
  });
}, observerOptions);

// 给需要动画的元素添加初始样式和观察
function initScrollAnimations() {
  const animateElements = document.querySelectorAll(
    '.feature-card, .screenshot-item, .section-header'
  );
  
  animateElements.forEach((el, index) => {
    el.style.opacity = '0';
    el.style.transform = 'translateY(30px)';
    el.style.transition = `opacity 0.6s ease ${index * 0.05}s, transform 0.6s ease ${index * 0.05}s`;
    observer.observe(el);
  });
}

// 页面加载完成后初始化
window.addEventListener('load', () => {
  initScrollAnimations();
});

// 下载按钮提示
document.querySelectorAll('.download-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    const platform = btn.querySelector('.dl-platform').textContent;
    alert(`${platform} 即将上线，敬请期待！\n\n当前为官网演示版本。`);
  });
});

// Hero 区手机轻微浮动效果
const phoneMockup = document.querySelector('.phone-mockup');
if (phoneMockup) {
  let floatAngle = 0;
  
  function floatAnimation() {
    floatAngle += 0.02;
    const yOffset = Math.sin(floatAngle) * 8;
    phoneMockup.style.transform = `translateY(${yOffset}px)`;
    requestAnimationFrame(floatAnimation);
  }
  
  floatAnimation();
}
