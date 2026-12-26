// The booking card. It lies on chapter III's paper page, after the sealed warranty, where the visitor trusts the company most,
// and the page's other buttons bring the same card up right where the visitor is, with that chapter's job already picked. When it is sent, the wax seal comes down on it.
// The company is made up and this is a showcase, so nothing is sent anywhere (the card says so). To make it real, send
// `new FormData(form)` where marked below.
import "./book.css";

export function setUpBooking({ hold, letGo }) { // hold / letGo: stop and free the page's scrolling
  const card = document.getElementById("book"), here = document.getElementById("book-here");
  // the card on the page is the dialog's own, copied, with the new roof picked
  here.append(card.querySelector(".slip").cloneNode(true), card.querySelector(".wax").cloneNode(true));
  here.querySelector("h2").removeAttribute("id"); here.querySelector('input[value="A new roof"]').checked = true;
  for (const place of [card, here]) {
    const form = place.querySelector("form");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      // the place to send `new FormData(form)` from, on a real site
      place.querySelector(".who").textContent = form.elements.name.value.trim().split(/\s+/)[0];
      place.style.setProperty("--tall", getComputedStyle(place.querySelector(".slip")).height); // it keeps its height, so the page under it does not move
      place.classList.add("sent");
    });
  }
  // (caught before the page's smooth scrolling sees the click, or it would travel to the link's place)
  addEventListener("click", (e) => {
    const asked = e.target.closest?.('a[href="#book"]'); if (!asked) return;
    e.preventDefault(); e.stopImmediatePropagation();
    card.classList.remove("sent");
    const job = card.querySelector(`input[value="${asked.dataset.job ?? "Not sure yet"}"]`); job.checked = true;
    card.showModal(); hold(); job.focus({ preventScroll: true });
  }, true);
  card.addEventListener("close", letGo);
  card.addEventListener("click", (e) => { if (e.target === card || e.target.closest(".shut")) card.close(); });
}
