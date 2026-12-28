// 1. The S-Log / Graded slider in the opening frame
const frame = document.querySelector('.frame');
const slider = document.querySelector('.grade-slider');

function moveCut() {
  frame.style.animation = 'none'; // stop the opening animation once someone uses the slider
  frame.style.setProperty('--cut', slider.value / 100);
}
slider.addEventListener('input', moveCut);

// 2. The colour bars: each one changes the colour grade of the frame
const gradeButtons = document.querySelectorAll('.grades button');

gradeButtons.forEach((button) => {
  button.addEventListener('click', () => {
    frame.dataset.grade = button.dataset.grade;
    gradeButtons.forEach((other) => other.setAttribute('aria-pressed', other === button));
  });
});

// 3. Picture spaces: if a photo is missing, show its [TODO] label.
//    A photo saved as .jpeg, .png or .webp instead of .jpg is found too.
document.querySelectorAll('.shot img[src^="images/"], .portrait img').forEach((img) => {
  const name = img.getAttribute('src').replace('.jpg', '');
  const otherEndings = ['.jpeg', '.png', '.webp'];

  function tryNext() {
    const ending = otherEndings.shift();
    if (ending) img.src = name + ending;
    else img.closest('.shot').classList.add('is-empty');
  }
  img.addEventListener('error', tryNext);
  if (img.complete && img.naturalWidth === 0) tryNext();
});

// 4. ONE (IN A) HUNDRED: the fire burns and the wheel turns only while they are on screen
const poster = document.querySelector('.band-poster');

new IntersectionObserver((entries) => {
  poster.classList.toggle('is-burning', entries[0].isIntersecting);
}).observe(poster);

// 5. Looping videos: they play while they are on screen, and the button pauses them.
//    For people who turn off animation, they wait until Play is pressed.
const lessMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

document.querySelectorAll('.loop').forEach((box) => {
  const clip = box.querySelector('video');
  const button = box.querySelector('.loop-button');
  let wanted = !lessMotion;
  button.hidden = false;
  clip.muted = true; // browsers only let silent videos start by themselves

  const play = () => clip.play().catch(() => {}); // some phones block this to save battery
  clip.addEventListener('play', () => { button.textContent = 'Pause'; });
  clip.addEventListener('pause', () => { button.textContent = 'Play'; });

  button.addEventListener('click', () => {
    wanted = clip.paused;
    if (wanted) play();
    else clip.pause();
  });

  new IntersectionObserver((entries) => {
    if (entries[0].isIntersecting && wanted) play();
    else clip.pause();
  }, { threshold: 0.2 }).observe(box);
});

// 6. The final reel (Facebook) and the music video (YouTube).
//    Online, they start by themselves when they come on screen, without sound: browsers only
//    allow that. The sound button in each player turns the sound on.
//    When the page is opened as a file, Facebook waits for a click and YouTube opens in a new tab.
const online = location.protocol.startsWith('http');
const reel = document.querySelector('[data-facebook]');
const musicVideo = document.querySelector('[data-youtube]');

// Calls start() the first time a box comes on screen, then pauses and restarts its player
function playOnScreen(box, start) {
  let player = null;
  new IntersectionObserver((entries) => {
    const onScreen = entries[0].isIntersecting;
    if (!player && onScreen) player = start();
    else if (player && onScreen) player.play();
    else if (player) player.pause();
  }, { threshold: 0.3 }).observe(box);
}

function startYouTube(silent) {
  const id = musicVideo.dataset.youtube;
  const site = 'https://www.youtube-nocookie.com';
  const frame = document.createElement('iframe');
  frame.src = site + '/embed/' + id + '?autoplay=1&mute=' + (silent ? 1 : 0) +
    '&loop=1&playlist=' + id + '&playsinline=1&rel=0&enablejsapi=1';
  frame.title = 'Final music video on YouTube';
  frame.referrerPolicy = 'strict-origin-when-cross-origin';
  frame.allow = 'autoplay; encrypted-media; picture-in-picture; fullscreen';
  musicVideo.replaceChildren(frame); // swap the picture for the player

  const tell = (order) => frame.contentWindow.postMessage(
    JSON.stringify({ event: 'command', func: order, args: [] }), site);
  return { play: () => tell('playVideo'), pause: () => tell('pauseVideo') };
}

function startFacebook() {
  let player = null;
  let onScreen = true;

  const box = document.createElement('div');
  box.className = 'fb-video';
  box.dataset.href = reel.dataset.facebook;
  box.dataset.autoplay = 'true';
  box.dataset.showText = 'false';
  box.dataset.width = 'auto';

  // Facebook's own script is the only way to make the reel start by itself.
  // If it cannot load, the normal player stays and waits for a click.
  window.fbAsyncInit = () => {
    reel.replaceChildren(box);
    FB.Event.subscribe('xfbml.ready', (message) => {
      if (message.type !== 'video') return;
      player = message.instance;
      player.mute();
      if (onScreen) player.play();
      player.subscribe('finishedPlaying', () => player.play()); // start again at the end
    });
    FB.init({ xfbml: true, version: 'v24.0' });
  };
  const code = document.createElement('script');
  code.src = 'https://connect.facebook.net/en_US/sdk.js';
  code.crossOrigin = 'anonymous';
  document.body.append(code);

  return {
    play() { onScreen = true; if (player) player.play(); },
    pause() { onScreen = false; if (player) player.pause(); },
  };
}

if (online && !lessMotion) {
  playOnScreen(musicVideo, () => startYouTube(true));
  playOnScreen(reel, startFacebook);
} else if (online) {
  // For people who turn off animation: nothing moves until they click
  musicVideo.addEventListener('click', (event) => {
    event.preventDefault();
    startYouTube(false);
  });
}
// 7. The Menu button on phones and small screens
const menu = document.querySelector('.menu');
const menuButton = document.querySelector('.menu-button');

function setMenu(open) {
  menu.classList.toggle('is-open', open);
  menuButton.setAttribute('aria-expanded', open);
}
menuButton.addEventListener('click', () => setMenu(!menu.classList.contains('is-open')));

// Close the menu after choosing a section, or when Escape is pressed
menu.addEventListener('click', (event) => {
  if (event.target.closest('a')) setMenu(false);
});
document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && menu.classList.contains('is-open')) {
    setMenu(false);
    menuButton.focus();
  }
});
