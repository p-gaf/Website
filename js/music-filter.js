(function () {
  "use strict";

  var songsEl = document.getElementById("songs");
  var filterEl = document.getElementById("filter");
  var emptyEl = document.getElementById("empty");
  var state = { songs: [], role: "all" };

  function escape(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function rolesLabel(roles) {
    return roles.map(function (r) { return r.charAt(0).toUpperCase() + r.slice(1); }).join(", ");
  }

  function isScore(s) { return s.roles.indexOf("scoring") !== -1; }

  // Optional non-filterable aside, e.g. "(album cover)". When note_link is set
  // the text becomes a link to the related page, with a hover tooltip.
  function noteHtml(s) {
    if (!s.note) return "";
    var inner = escape(s.note);
    if (s.note_link) {
      inner = '<a href="' + escape(s.note_link) + '"' +
              (s.note_title ? ' title="' + escape(s.note_title) + '"' : '') +
              '>' + inner + '</a>';
    }
    return ' <span class="note">(' + inner + ')</span>';
  }

  function songRow(s) {
    var streams = [];
    function link(url, label) {
      return '<a href="' + escape(url) + '" target="_blank" rel="noopener noreferrer">' + label + '</a>';
    }
    if (s.spotify) streams.push(link(s.spotify, "Spotify"));
    if (s.apple_music) streams.push(link(s.apple_music, "Apple Music"));

    return (
      '<div class="song">' +
        '<img class="cover" src="' + escape(s.cover) + '" alt="' + escape(s.title + " cover") + '" loading="lazy">' +
        '<div class="meta">' +
          '<span class="title">' + escape(s.title) + '</span> &mdash; ' +
          '<span class="artist">' + escape(s.artist) + '</span><br>' +
          '<span class="tags">' + escape(rolesLabel(s.roles)) + noteHtml(s) + '</span>' +
          '<span class="year"> &middot; ' + escape(String(s.year)) + '</span>' +
        '</div>' +
        '<div class="streams">' + streams.join('<span class="sep">·</span>') + '</div>' +
      '</div>'
    );
  }

  // Player URL from the ordinary watch link, so songs.json only has to hold the
  // link you'd share. Unlisted Vimeo videos need their privacy hash passed as ?h=.
  function embedUrl(s) {
    var m;
    if (s.youtube && (m = s.youtube.match(/[?&]v=([\w-]{11})/))) {
      return "https://www.youtube-nocookie.com/embed/" + m[1];
    }
    if (s.vimeo && (m = s.vimeo.match(/vimeo\.com\/(\d+)(?:\/(\w+))?/))) {
      return "https://player.vimeo.com/video/" + m[1] + (m[2] ? "?h=" + m[2] : "");
    }
    return null;
  }

  function scoreBlock(s) {
    var src = embedUrl(s);
    return (
      '<div class="score">' +
        '<p class="score-title">' +
          '<span class="title">' + escape(s.title) + '</span> &mdash; ' +
          '<span class="artist">Dir. ' + escape(s.director) + '</span>' +
          '<span class="year"> &middot; ' + escape(String(s.year)) + '</span>' +
        '</p>' +
        (src
          ? '<div class="embed"><iframe src="' + escape(src) + '" title="' + escape(s.title) + '"' +
            ' loading="lazy" allow="fullscreen; picture-in-picture; encrypted-media" allowfullscreen></iframe></div>'
          : '') +
      '</div>'
    );
  }

  function render() {
    var role = state.role;
    var list, html;

    if (role === "scoring") {
      // Scores are a separate body of work: shown only under their own filter,
      // as full-width players rather than credit rows.
      list = state.songs.filter(isScore);
      html = list.map(scoreBlock).join("");
    } else {
      list = state.songs.filter(function (s) {
        return !isScore(s) && (role === "all" || s.roles.indexOf(role) !== -1);
      });
      html = list.map(songRow).join("");
    }

    songsEl.innerHTML = html;
    emptyEl.style.display = list.length ? "none" : "";
  }

  function setRole(role) {
    state.role = role;
    var buttons = filterEl.querySelectorAll("button");
    for (var i = 0; i < buttons.length; i++) {
      buttons[i].classList.toggle("active", buttons[i].getAttribute("data-role") === role);
    }
    render();
  }

  filterEl.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-role]");
    if (!b) return;
    setRole(b.getAttribute("data-role"));
  });

  fetch("/data/songs.json")
    .then(function (r) {
      if (!r.ok) throw new Error("songs.json: " + r.status);
      return r.json();
    })
    .then(function (data) {
      // Display order == file order. Deliberate: release dates don't always
      // match how the work groups (same-day EP tracks, production order), so
      // the order is curated by hand in data/songs.json rather than sorted.
      state.songs = data;
      render();
    })
    .catch(function (err) {
      songsEl.innerHTML =
        '<p style="font-style: italic; color: #a01a1a;">Could not load songs.json.' +
        ' If you are previewing locally, run <code>python3 scripts/serve.py</code> instead of opening the file directly.</p>';
      console.error(err);
    });
})();
