import React, { useEffect, useState } from "react";
import { Download, MoreVertical, Share, X } from "lucide-react";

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
  const [ios, setIos] = useState(false);

  useEffect(() => {
    if (isStandalone()) return undefined;
    if (sessionStorage.getItem(SESSION_KEY) === "1") return undefined;

    setIos(isIos());
    // Always show for non-installed browsers — Chrome often withholds
    // beforeinstallprompt after an uninstall until engagement criteria reset.
    setVisible(true);

    const onBeforeInstall = (e) => {
      e.preventDefault();
      setDeferred(e);
      setVisible(true);
    };

    const onInstalled = () => {
      setDeferred(null);
      setVisible(false);
    };

    window.addEventListener("beforeinstallprompt", onBeforeInstall);
    window.addEventListener("appinstalled", onInstalled);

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

  const canOneTap = Boolean(deferred);

  return (
    <div className="sanwo-page install-prompt-slot">
      <div className="install-prompt" role="dialog" aria-label="Install Sanwo">
        <div className="install-prompt__body">
          <strong>{ios ? "Add Sanwo to your Home Screen" : "Install Sanwo"}</strong>
          <p>
            {canOneTap ? (
              <>Install the app for quicker access and a full-screen experience.</>
            ) : ios ? (
              <>
                Tap <Share size={14} className="install-prompt__inline-icon" aria-hidden="true" />{" "}
                Share, then <em>Add to Home Screen</em>.
              </>
            ) : (
              <>
                Tap <MoreVertical size={14} className="install-prompt__inline-icon" aria-hidden="true" />{" "}
                then <em>Install app</em> (or <em>Add to Home screen</em>).
              </>
            )}
          </p>
        </div>
        <div className="install-prompt__actions">
          {canOneTap && (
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
