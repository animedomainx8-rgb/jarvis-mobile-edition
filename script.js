const selfieBtn = document.getElementById('selfie-btn');
const selfieInput = document.getElementById('selfie-input');

if (selfieBtn && selfieInput) {
  selfieBtn.addEventListener('click', () => selfieInput.click());

  selfieInput.addEventListener('change', () => {
    const file = selfieInput.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.split(',')[1] : '';
      const q = (input && input.value.trim()) || 'Look at me through the front camera and tell me what you see.';
      if (input) input.value = '';
      if (typeof askVision === 'function') {
        askVision(base64, file.type || 'image/jpeg', q);
      }
    };
    reader.readAsDataURL(file);
    selfieInput.value = '';
  });
}
