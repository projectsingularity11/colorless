// Normalized screen-relative analog axes with a small center dead zone.
export function stickVector(dx, dy, radius) {
  const distance = Math.hypot(dx, dy);
  const dead = radius * 0.13;
  if (distance <= dead) return { x: 0, y: 0 };
  const strength = Math.min(1, (distance - dead) / (radius - dead));
  return { x: (dx / distance) * strength, y: (dy / distance) * strength };
}

// During a thumbstick gesture, some browsers suppress compatibility clicks
// from the second finger. Act on its pointer-up instead, retaining native
// click for keyboard, mouse, and assistive activation.
let lastTouch;
export function bindTap(button, action) {
  let contact;
  button.onpointerdown = (e) => {
    if (e.pointerType === "touch")
      contact = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  button.onpointercancel = (e) => {
    if (contact?.id === e.pointerId) contact = undefined;
  };
  button.onpointerup = (e) => {
    if (contact?.id !== e.pointerId) return;
    const { x, y } = contact;
    contact = undefined;
    if (
      Math.hypot(e.clientX - x, e.clientY - y) > 16 ||
      !button.contains(document.elementFromPoint(e.clientX, e.clientY))
    )
      return;
    lastTouch = { time: performance.now(), x: e.clientX, y: e.clientY };
    e.stopPropagation();
    action();
  };
  button.onclick = (e) => {
    e.stopPropagation();
    if (e.detail && e.pointerType === "touch") return;
    if (
      e.detail &&
      lastTouch &&
      performance.now() - lastTouch.time < 550 &&
      Math.hypot(e.clientX - lastTouch.x, e.clientY - lastTouch.y) < 18
    )
      return;
    action();
  };
}

export function touchControls(root, { enabled, turn, act }) {
  const stick = root.querySelector("#touch-stick");
  const knob = stick.querySelector("b");
  const look = root.querySelector("#touch-look");
  const hint = root.querySelector("#touch-hint");
  const interact = root.querySelector("#touch-act");
  const interactLabel = interact.querySelector("span");
  const twirlLabel = root.querySelector("#touch-twirl span");
  let moveContact, lookContact;
  let moved = false,
    looked = false;
  const input = { x: 0, y: 0 };
  const showHint = () => {
    hint.hidden = moved && looked;
  };

  function resetMove() {
    const id = moveContact?.id;
    moveContact = undefined;
    input.x = input.y = 0;
    stick.classList.remove("dragging");
    knob.style.removeProperty("transform");
    if (id !== undefined && stick.hasPointerCapture(id))
      stick.releasePointerCapture(id);
  }
  function resetLook() {
    const id = lookContact?.id;
    lookContact = undefined;
    if (id !== undefined && look.hasPointerCapture(id))
      look.releasePointerCapture(id);
  }

  stick.onpointerdown = (e) => {
    if (!enabled() || e.pointerType === "mouse" || moveContact) return;
    const radius = Math.max(21, stick.clientWidth * 0.3);
    moveContact = { id: e.pointerId, x: e.clientX, y: e.clientY, radius };
    stick.setPointerCapture(e.pointerId);
    stick.classList.add("dragging");
  };
  stick.onpointermove = (e) => {
    if (e.pointerId !== moveContact?.id || !enabled()) return;
    const dx = e.clientX - moveContact.x;
    const dy = e.clientY - moveContact.y;
    Object.assign(input, stickVector(dx, dy, moveContact.radius));
    knob.style.transform = `translate(${input.x * moveContact.radius}px, ${input.y * moveContact.radius}px)`;
    if (!moved && Math.hypot(input.x, input.y) > 0.35) {
      moved = true;
      showHint();
    }
  };
  stick.onpointerup =
    stick.onpointercancel =
    stick.onlostpointercapture =
      (e) => {
        if (e.pointerId === moveContact?.id) resetMove();
      };

  look.onpointerdown = (e) => {
    if (!enabled() || e.pointerType === "mouse" || lookContact) return;
    lookContact = { id: e.pointerId, x: e.clientX, y: e.clientY };
    look.setPointerCapture(e.pointerId);
  };
  look.onpointermove = (e) => {
    if (e.pointerId !== lookContact?.id || !enabled()) return;
    const dx = e.clientX - lookContact.x;
    const dy = e.clientY - lookContact.y;
    lookContact.x = e.clientX;
    lookContact.y = e.clientY;
    turn(dx, dy);
    if (!looked && Math.hypot(dx, dy) >= 4) {
      looked = true;
      showHint();
    }
  };
  look.onpointerup =
    look.onpointercancel =
    look.onlostpointercapture =
      (e) => {
        if (e.pointerId === lookContact?.id) resetLook();
      };

  for (const key of ["guide", "pause", "act", "twirl", "jump"]) {
    bindTap(root.querySelector("#touch-" + key), () => {
      if (enabled()) act(key);
    });
  }

  return {
    input,
    reset() {
      resetMove();
      resetLook();
    },
    update(label, bud) {
      const hidden = !label;
      if (interact.hidden !== hidden) interact.hidden = hidden;
      if (interactLabel.textContent !== label)
        interactLabel.textContent = label;
      const spin = bud ? "Open bud" : "Twirl";
      if (twirlLabel.textContent !== spin) twirlLabel.textContent = spin;
    },
  };
}
