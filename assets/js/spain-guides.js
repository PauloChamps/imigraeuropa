/* Adicione apenas IDs reais de vídeos quando estiverem publicados. */
(function(){"use strict";const videos={};
document.querySelectorAll("iframe[data-video-key]").forEach(function(frame){const id=videos[frame.dataset.videoKey];if(!id||!/[A-Za-z0-9_-]{11}/.test(id)||id.length!==11)return;frame.removeAttribute("srcdoc");frame.src="https://www.youtube-nocookie.com/embed/"+encodeURIComponent(id);frame.allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture";frame.allowFullscreen=true;});})();
