import React, { Component } from "react";
import { ArrowLeftRight, CalendarClock, ShieldCheck } from "lucide-react";
import "../../styles/onboarding.scss";

const SLIDES = [
  {
    icon: ArrowLeftRight,
    title: "Track money both ways",
    text: "See exactly who owes you and who you owe, all in one clean list.",
  },
  {
    icon: CalendarClock,
    title: "Stay ahead of due dates",
    text: "Overdue and upcoming debts surface first so nothing slips by.",
  },
  {
    icon: ShieldCheck,
    title: "Private and free",
    text: "Your records stay with you. Sign in to sync across devices.",
  },
];

class Onboarding extends Component {
  state = { index: 0, touchStartX: null };

  finish = (path) => {
    localStorage.setItem("sanwo-onboarded", "true");
    this.props.history.push(path);
  };

  next = () => {
    this.setState((s) => ({
      index: Math.min(s.index + 1, SLIDES.length - 1),
    }));
  };

  prev = () => {
    this.setState((s) => ({
      index: Math.max(s.index - 1, 0),
    }));
  };

  onTouchStart = (e) => {
    this.setState({ touchStartX: e.changedTouches[0].clientX });
  };

  onTouchEnd = (e) => {
    const { touchStartX, index } = this.state;
    if (touchStartX == null) return;
    const dx = e.changedTouches[0].clientX - touchStartX;
    if (dx < -40 && index < SLIDES.length - 1) this.next();
    else if (dx > 40 && index > 0) this.prev();
    this.setState({ touchStartX: null });
  };

  render() {
    const { index } = this.state;
    const slide = SLIDES[index];
    const Icon = slide.icon;
    const last = index === SLIDES.length - 1;

    return (
      <div className="onboarding">
        <button type="button" className="onboarding__skip" onClick={() => this.finish("/login")}>
          Skip
        </button>
        <div
          className="onboarding__body"
          onTouchStart={this.onTouchStart}
          onTouchEnd={this.onTouchEnd}
        >
          <div className="onboarding__logo">
            <span className="sanwo-logo-mark" aria-hidden="true">
              <i />
              <i />
              <i />
            </span>
            <span>
              sanwo<span className="dot">.</span>
            </span>
          </div>
          <div className="onboarding__icon">
            <Icon size={36} strokeWidth={1.75} />
          </div>
          <h1 className="onboarding__title">{slide.title}</h1>
          <p className="onboarding__text">{slide.text}</p>
          <div className="onboarding__dots">
            {SLIDES.map((_, i) => (
              <button
                key={i}
                type="button"
                className={i === index ? "active" : ""}
                aria-label={`Slide ${i + 1}`}
                onClick={() => this.setState({ index: i })}
              />
            ))}
          </div>
        </div>
        <div className="onboarding__actions">
          {last ? (
            <>
              <button
                type="button"
                className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
                onClick={() => this.finish("/register")}
              >
                Create a free account
              </button>
              <button
                type="button"
                className="sanwo-btn sanwo-btn--secondary sanwo-btn--block"
                onClick={() => this.finish("/login")}
              >
                I already have an account
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                className="sanwo-btn sanwo-btn--primary sanwo-btn--block"
                onClick={this.next}
              >
                Next
              </button>
              <button
                type="button"
                className="sanwo-btn sanwo-btn--secondary sanwo-btn--block"
                onClick={() => this.finish("/login")}
              >
                I already have an account
              </button>
            </>
          )}
        </div>
      </div>
    );
  }
}

export default Onboarding;
