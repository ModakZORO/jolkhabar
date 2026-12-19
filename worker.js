document.addEventListener("DOMContentLoaded", () => {
  // 1. Cardboard 3D press & subtle tilt effect on food cards
  const cards = document.querySelectorAll(".card");

  cards.forEach((card) => {
    // Smooth subtle tilt when hovering with a mouse
    card.addEventListener("mousemove", (e) => {
      if (card.classList.contains("card-pressed")) return;
      const rect = card.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      const centerX = rect.width / 2;
      const centerY = rect.height / 2;
      const rotateX = ((y - centerY) / centerY) * -5;
      const rotateY = ((x - centerX) / centerX) * 5;

      card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
    });

    card.addEventListener("mouseleave", () => {
      card.style.transform = "";
    });

    // Push back like real cardboard on click
    card.addEventListener("click", () => {
      card.classList.remove("card-pressed");
      void card.offsetWidth; // trigger reflow so animation replays cleanly
      card.classList.add("card-pressed");

      setTimeout(() => {
        card.classList.remove("card-pressed");
      }, 280);
    });
  });

  // 2. Corner Robot with 12 community & society benefit lines
  const robotBtn = document.getElementById("robotBtn");
  const robotSpeech = document.getElementById("robotSpeech");

  const lines = [
    "We source fresh vegetables every morning from local farmers, helping neighborhood growers earn a steady income.",
    "By keeping our prices honest and pocket-friendly, students and working families can always enjoy a warm, filling meal.",
    "We cook fresh in small batches so food waste stays low and every plate reaches you piping hot.",
    "Every spice and ingredient is bought from nearby local shops, keeping money circulating right inside our community.",
    "Clean kitchens and safe cooking oil mean our neighbors get street food they can trust every single evening.",
    "Our evening stall gives tired commuters, students, and workers a friendly place to unwind and share a smile.",
    "We focus on simple, eco-conscious serving practices and avoid unnecessary plastic wherever possible.",
    "Supporting Jolkhabar directly supports local youth employment and hands-on kitchen skills.",
    "We never compromise on hygiene, helping raise the standard of safe street food in our entire locality.",
    "A quick, affordable dinner from us saves busy parents and working individuals precious time after a long day.",
    "We welcome everyone with equal warmth—turning a simple snack corner into a true neighborhood gathering spot.",
    "Your trust helps us grow responsibly and reinvest back into better quality for the whole community!"
  ];

  let lineIndex = 0;

  // Show the initial welcome bubble briefly after page loads
  setTimeout(() => {
    robotSpeech.classList.add("show");
  }, 600);

  robotBtn.addEventListener("click", () => {
    // Update text
    robotSpeech.textContent = lines[lineIndex];
    lineIndex = (lineIndex + 1) % lines.length;

    // Show bubble
    robotSpeech.classList.add("show");

    // Hop animation on the robot
    robotBtn.classList.remove("robot-hop");
    void robotBtn.offsetWidth;
    robotBtn.classList.add("robot-hop");
  });
});
