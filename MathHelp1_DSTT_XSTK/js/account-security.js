(function () {
  const session=window.MathHelpSession;
  if (!session) return;
  const recovery=document.getElementById('recover-account');
  const settings=document.getElementById('account-security');
  if (settings && session.user) {
    settings.hidden=false;
    settings.querySelector('[data-backup]').onclick=()=>document.querySelector('#study-data [data-export]').click();
  }
  if (recovery) recovery.hidden=false;
  for (const form of document.querySelectorAll('#recover-account form, #account-security form')) {
    const action=form.dataset.action || 'reset-password';
    const button=form.querySelector('button');
    const status=form.querySelector('[role=status]');
    form.onsubmit=async event=>{
      event.preventDefault();
      if (button.disabled) return;
      const values=Object.fromEntries(new FormData(form));
      if(action==='delete-account') {
        if (!confirm('Xóa vĩnh viễn tài khoản, tiến độ và các lớp bạn đã tạo? Thao tác này không hoàn tác được.')) return;
        values.confirm=true;
      }
      status.textContent='Đang kiểm tra…';
      button.disabled=true;
      const result=await session.request(action,values);
      button.disabled=false;
      if (!result.ok) { status.textContent=result.error; return; }
      form.reset();
      if (action==='delete-account') return session.endSession();
      status.textContent=result.recovery || 'Đã đặt lại mật khẩu và hủy các phiên cũ. Bạn có thể đăng nhập lại.';
    };
  }
})();
