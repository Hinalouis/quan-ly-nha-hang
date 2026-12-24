import { isManager } from "./manager.mjs?v=2";

async function checkManager() {
  window.bayManagerActive = await isManager();
}
for (const name of ["bay-manager-change", "pageshow", "focus"])
  window.addEventListener(name, checkManager);
setInterval(checkManager, 30000);
checkManager();
for (const id of ["backup", "restore"]) {
  document.getElementById(id)?.addEventListener(
    "click",
    (event) => {
      if (window.bayManagerActive) return;
      event.preventDefault();
      event.stopImmediatePropagation();
      window.location.hash = "dashboard";
      alert("Mở Dashboard bằng mã quản lý để dùng chức năng này.");
    },
    true,
  );
}
