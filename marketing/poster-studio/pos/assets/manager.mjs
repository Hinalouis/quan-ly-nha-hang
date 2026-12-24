export async function isManager() {
  try {
    return (await fetch("/api/qr/manager", { cache: "no-store" })).ok;
  } catch {
    return false;
  }
}
async function changeSession(path, key) {
  const response = await fetch("/api/qr/manager/" + path, {
    method: "POST",
    headers: key ? { Authorization: "Bearer " + key } : {},
  });
  return response.ok;
}

export function managerGate(React) {
  const { createElement: h, useState, useEffect } = React;
  return function ManagerGate({ View, label }) {
    const [mode, setMode] = useState("checking");
    const [key, setKey] = useState("");
    const [message, setMessage] = useState("");
    const [busy, setBusy] = useState(false);
    useEffect(() => {
      let mounted = true;
      async function verify() {
        const allowed = await isManager();
        if (mounted) setMode(allowed ? "open" : "locked");
      }
      verify();
      document.addEventListener("visibilitychange", verify);
      const timer = setInterval(verify, 30000);
      return () => {
        mounted = false;
        clearInterval(timer);
        document.removeEventListener("visibilitychange", verify);
      };
    }, []);
    async function unlock(event) {
      event.preventDefault();
      if (busy) return;
      setBusy(true);
      setMessage("");
      try {
        if (!(await changeSession("unlock", key.trim()))) {
          setMessage("Mã quản lý không hợp lệ.");
        } else {
          setKey("");
          setMode("open");
          window.parent.dispatchEvent(new Event("bay-manager-change"));
        }
      } catch {
        setMessage("Chưa kết nối được. Hãy thử lại.");
      } finally {
        setBusy(false);
      }
    }
    async function lock() {
      try {
        await changeSession("lock");
      } catch {}
      setMode("locked");
      window.parent.dispatchEvent(new Event("bay-manager-change"));
    }
    if (mode === "open")
      return h(
        React.Fragment,
        null,
        h(
          "div",
          { className: "manager-toolbar" },
          h(
            "button",
            { type: "button", className: "btn btn-ghost", onClick: lock },
            "Khóa quản lý",
          ),
        ),
        h(View),
      );
    return h(
      "section",
      { className: "manager-gate" },
      h("h2", null, label),
      mode === "checking"
        ? h("p", { role: "status" }, "Đang kiểm tra quyền…")
        : h(
            "form",
            { onSubmit: unlock },
            h(
              "label",
              null,
              "Mã quản lý",
              h("input", {
                type: "password",
                autoComplete: "current-password",
                required: true,
                value: key,
                onChange: (event) => setKey(event.target.value),
              }),
            ),
            h(
              "button",
              { type: "submit", className: "btn btn-primary", disabled: busy },
              busy ? "Đang mở…" : "Mở mục quản lý",
            ),
            message && h("p", { role: "alert" }, message),
          ),
    );
  };
}
