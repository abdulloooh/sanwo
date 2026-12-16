import React, { useEffect, useState } from "react";
import { Download, Share, X } from "lucide-react";

const SESSION_KEY = "sanwo-install-dismissed";

function isStandalone() {
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    window.navigator.standalone === true
  );
}

function isIos() {
  const ua = window.navigator.userAgent || "";
  return /iPad|iPhone|iPod/.test(ua) && !window.MSStream;
}

export default function InstallPrompt() {
  const [deferred, setDeferred] = useState(null);
  const [visible, setVisible] = useState(false);
  const [iosHint, setIosHint] = useState(false);

  useEffect(() => {
    if (isStandalone()) return undefined;
    if (sessionStorage.getItem(SESSION_KEY) === "1") return undefined;

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferred(e);
      setIosHint(false);
      setVisible(true);
    };

    const onInstalled = () => {
      setDeferred(null);
      setVisible(false);
      setIosHint(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

    if (isIos()) {
      setIosHint(true);
      setVisible(true);
    }

    return () => {
      window.removeEventListener("beforeinstallprompt", onBeforeInstall);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  if (!visible || isStandalone()) return null;

  const dismiss = () => {
    sessionStorage.setItem(SESSION_KEY, "1");
    setVisible(false);
  };

  const install = async () => {
    if (!deferred) return;
    deferred.prompt();
    try {
      await deferred.userChoice;
    } catch (_) {
      /* ignore */
    }
    setDeferred(null);
    setVisible(false);
  };

  return (
    <div className="sanwo-page install-prompt-slot">
      <div className="install-prompt" role="dialog" aria-label="Install Sanwo">
        <div className="install-prompt__body">
          <strong>{iosHint ? "Add Sanwo to your Home Screen" : "Install Sanwo"}</strong>
          <p>
            {iosHint ? (
              <>
                Tap <Share size={14} style={{ verticalAlign: "middle" }} /> Share, then{" "}
                <em>Add to Home Screen</em>.
              </>
            ) : (
              <>Install the app for quicker access and a full-screen experience.</>
            )}
          </p>
        </div>
        <div className="install-prompt__actions">
          {!iosHint && deferred && (
            <button type="button" className="sanwo-btn sanwo-btn--primary" onClick={install}>
              <Download size={16} /> Install
            </button>
          )}
          <button
            type="button"
            className="sanwo-icon-btn"
            onClick={dismiss}
            aria-label="Dismiss"
          >
            <X size={18} />
          </button>
        </div>
      </div>
    </div>
  );
}
