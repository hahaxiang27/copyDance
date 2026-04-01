const STORAGE_KEY = "dance-practice-tool:v2";

const elements = {
  homeView: document.getElementById("homeView"),
  practiceView: document.getElementById("practiceView"),
  brandButton: document.getElementById("brandButton"),
  homeButton: document.getElementById("homeButton"),
  fileInput: document.getElementById("videoFileInput"),
  urlInput: document.getElementById("videoUrlInput"),
  loadUrlButton: document.getElementById("loadUrlButton"),
  practiceVideo: document.getElementById("practiceVideo"),
  videoOverlay: document.getElementById("videoOverlay"),
  videoStage: document.getElementById("videoStage"),
  sessionTitle: document.getElementById("sessionTitle"),
  sourceBadge: document.getElementById("sourceBadge"),
  timeCurrent: document.getElementById("timeCurrent"),
  timeDuration: document.getElementById("timeDuration"),
  scrubber: document.getElementById("scrubber"),
  loopTrackSegment: document.getElementById("loopTrackSegment"),
  loopMarkerA: document.getElementById("loopMarkerA"),
  loopMarkerB: document.getElementById("loopMarkerB"),
  loopRangeLabel: document.getElementById("loopRangeLabel"),
  loopStatusLabel: document.getElementById("loopStatusLabel"),
  controlsPanel: document.getElementById("controlsPanel"),
  controlsPanelBody: document.getElementById("controlsPanelBody"),
  controlsCollapseButton: document.getElementById("controlsCollapseButton"),
  playToggleButton: document.getElementById("playToggleButton"),
  jumpBackFiveButton: document.getElementById("jumpBackFiveButton"),
  jumpBackTwoButton: document.getElementById("jumpBackTwoButton"),
  jumpForwardTwoButton: document.getElementById("jumpForwardTwoButton"),
  jumpForwardFiveButton: document.getElementById("jumpForwardFiveButton"),
  speedGroup: document.getElementById("speedGroup"),
  muteToggleButton: document.getElementById("muteToggleButton"),
  volumeInput: document.getElementById("volumeInput"),
  fullscreenButton: document.getElementById("fullscreenButton"),
  mirrorButton: document.getElementById("mirrorButton"),
  loopToggleButton: document.getElementById("loopToggleButton"),
  setPointAButton: document.getElementById("setPointAButton"),
  setPointBButton: document.getElementById("setPointBButton"),
  saveClipButton: document.getElementById("saveClipButton"),
  updateClipButton: document.getElementById("updateClipButton"),
  clearLoopButton: document.getElementById("clearLoopButton"),
  loopHint: document.getElementById("loopHint"),
  savedClips: document.getElementById("savedClips"),
  metronomeToggleButton: document.getElementById("metronomeToggleButton"),
  bpmInput: document.getElementById("bpmInput"),
  notesInput: document.getElementById("notesInput"),
  copyNotesButton: document.getElementById("copyNotesButton"),
  cameraPreviewButton: document.getElementById("cameraPreviewButton"),
  recordHint: document.getElementById("recordHint"),
  parallelModeRoot: document.getElementById("parallelModeRoot"),
  parallelModeStage: document.getElementById("parallelModeStage"),
  parallelTopControls: document.getElementById("parallelTopControls"),
  parallelLiveLayout: document.getElementById("parallelLiveLayout"),
  parallelRecordButton: document.getElementById("parallelRecordButton"),
  parallelPauseButton: document.getElementById("parallelPauseButton"),
  parallelStopButton: document.getElementById("parallelStopButton"),
  parallelOriginalViewport: document.getElementById("parallelOriginalViewport"),
  parallelOriginalShell: document.getElementById("parallelOriginalShell"),
  parallelOriginalVideo: document.getElementById("parallelOriginalVideo"),
  parallelPreviewVideo: document.getElementById("parallelPreviewVideo"),
  parallelPlaybackView: document.getElementById("parallelPlaybackView"),
  parallelPlaybackVideo: document.getElementById("parallelPlaybackVideo"),
  parallelDownloadButton: document.getElementById("parallelDownloadButton"),
  parallelReturnButton: document.getElementById("parallelReturnButton"),
  parallelReplayButton: document.getElementById("parallelReplayButton"),
  parallelStatusPill: document.getElementById("parallelStatusPill"),
  parallelCountdown: document.getElementById("parallelCountdown"),
  parallelRendering: document.getElementById("parallelRendering"),
  parallelOrientationPrompt: document.getElementById("parallelOrientationPrompt"),
  toast: document.getElementById("toast"),
};

const state = {
  sourceType: null,
  sourceValue: "",
  sourceLabel: "",
  sourceMeta: null,
  sourceObjectUrl: "",
  videoKey: "",
  speed: 1,
  mirrored: false,
  loopA: null,
  loopB: null,
  loopEnabled: false,
  bpm: 96,
  notes: "",
  volume: 1,
  muted: false,
  controlsCollapsed: false,
  clips: [],
  activeClipId: null,
  parallelMode: false,
  recordingState: "idle",
  cameraPermissionState: "unknown",
  compositeVideoUrl: "",
  countdownValue: null,
  videoViewport: { zoom: "contain", offsetX: 0, offsetY: 0 },
  cameraStream: null,
  mediaRecorder: null,
  recordedChunks: [],
  compositeCanvas: null,
  compositeContext: null,
  compositeStream: null,
  compositeAnimationFrame: 0,
  parallelAudioContext: null,
  parallelAudioSourceNode: null,
  parallelAudioDestination: null,
  parallelAudioMonitoringConnected: false,
  compositeAudioMuted: false,
  countdownTimer: null,
  countdownToken: 0,
  recordingRange: null,
  orientationPromptVisible: false,
  postRecordingView: "preview",
  abortCompositeRender: false,
  compositeErrorLocked: false,
  viewportDrag: null,
  metronomePlaying: false,
  metronomeTimer: null,
  metronomeAudioContext: null,
};

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));

function isCoarsePointerDevice() {
  return window.matchMedia?.("(pointer: coarse)").matches || false;
}

function isLandscapeViewport() {
  return window.innerWidth >= window.innerHeight;
}

function requiresLandscapeForRecording() {
  return isCoarsePointerDevice();
}

function shouldBlockParallelRecording() {
  return requiresLandscapeForRecording() && !isLandscapeViewport();
}

function formatTime(seconds) {
  if (!Number.isFinite(seconds) || seconds < 0) return "00:00";
  const mins = Math.floor(seconds / 60).toString().padStart(2, "0");
  const secs = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${mins}:${secs}`;
}

function showToast(message) {
  elements.toast.textContent = message;
  elements.toast.classList.remove("hidden");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => elements.toast.classList.add("hidden"), 2600);
}

function loadStorage() {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '{"videos":{}}');
  } catch {
    return { videos: {} };
  }
}

function saveStorage(storage) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(storage));
}

function persistVideoState() {
  if (!state.videoKey) return;
  const storage = loadStorage();
  storage.videos[state.videoKey] = {
    speed: state.speed,
    mirrored: state.mirrored,
    loopA: state.loopA,
    loopB: state.loopB,
    loopEnabled: state.loopEnabled,
    bpm: state.bpm,
    notes: state.notes,
    volume: state.volume,
    muted: state.muted,
    clips: state.clips,
    activeClipId: state.activeClipId,
    sourceLabel: state.sourceLabel,
    sourceType: state.sourceType,
    updatedAt: Date.now(),
  };
  saveStorage(storage);
}

function getSavedVideoState(videoKey) {
  if (!videoKey) return null;
  return loadStorage().videos[videoKey] || null;
}

function updateView(view) {
  const showPractice = view === "practice";
  elements.homeView.classList.toggle("hidden", showPractice);
  elements.practiceView.classList.toggle("hidden", !showPractice);
  elements.homeButton.classList.toggle("hidden", !showPractice);
}

function createVideoKey(sourceType, sourceValue, meta = null) {
  if (sourceType === "url") return `url:${sourceValue}`;
  if (sourceType === "file" && meta) return `file:${meta.name}:${meta.size}:${meta.lastModified}`;
  return "";
}

function sanitizeUrl(value) {
  const input = value.trim();
  if (!input) return "";
  try {
    const parsed = new URL(input);
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.toString() : "";
  } catch {
    return "";
  }
}

function applySavedVideoState(payload) {
  if (!payload) {
    state.speed = 1;
    state.mirrored = false;
    state.loopA = null;
    state.loopB = null;
    state.loopEnabled = false;
    state.bpm = 96;
    state.notes = "";
    state.volume = 1;
    state.muted = false;
    state.clips = [];
    state.activeClipId = null;
    elements.bpmInput.value = "96";
    elements.notesInput.value = "";
    return;
  }

  state.speed = payload.speed || 1;
  state.mirrored = Boolean(payload.mirrored);
  state.loopA = Number.isFinite(payload.loopA) ? payload.loopA : null;
  state.loopB = Number.isFinite(payload.loopB) ? payload.loopB : null;
  state.loopEnabled = Boolean(payload.loopEnabled);
  state.bpm = clamp(Number(payload.bpm) || 96, 40, 240);
  state.notes = payload.notes || "";
  state.volume = Number.isFinite(Number(payload.volume)) ? clamp(Number(payload.volume), 0, 1) : 1;
  state.muted = Boolean(payload.muted);
  state.clips = Array.isArray(payload.clips)
    ? payload.clips
        .map((clip) => ({
          id: clip.id,
          name: clip.name,
          start: clip.start,
          end: clip.end,
          note: clip.note || "",
          createdAt: clip.createdAt || Date.now(),
        }))
        .filter((clip) => Number.isFinite(clip.start) && Number.isFinite(clip.end))
    : [];
  state.activeClipId = payload.activeClipId || null;
  elements.bpmInput.value = String(state.bpm);
  elements.notesInput.value = state.notes;
}

function updateSessionMeta() {
  elements.sessionTitle.textContent = state.sourceLabel || "等待载入视频";
  elements.sourceBadge.textContent = state.sourceType === "url" ? "链接视频" : state.sourceType === "file" ? "本地文件" : "未载入";
}

function showVideoMessage(message) {
  elements.videoOverlay.classList.remove("hidden");
  elements.videoOverlay.innerHTML = `<p>${message}</p>`;
}

function clearVideoMessage() {
  elements.videoOverlay.classList.add("hidden");
  elements.videoOverlay.innerHTML = "<p>先上传视频或导入链接，练习区会在这里展开。</p>";
}

function applyPreservePitch(video) {
  ["preservesPitch", "mozPreservesPitch", "webkitPreservesPitch"].forEach((prop) => {
    if (prop in video) video[prop] = true;
  });
}

function hasValidLoopRange() {
  return Number.isFinite(state.loopA) && Number.isFinite(state.loopB) && state.loopB > state.loopA;
}

function getActiveClip() {
  return state.clips.find((clip) => clip.id === state.activeClipId) || null;
}

function updateVideoAspect() {
  const width = Number(elements.practiceVideo.videoWidth);
  const height = Number(elements.practiceVideo.videoHeight);
  elements.videoStage.classList.remove("landscape-video", "portrait-video", "square-video");
  elements.videoStage.style.removeProperty("--video-aspect");
  if (!width || !height) return;
  elements.videoStage.style.setProperty("--video-aspect", `${width} / ${height}`);
  if (width > height) elements.videoStage.classList.add("landscape-video");
  else if (height > width) elements.videoStage.classList.add("portrait-video");
  else elements.videoStage.classList.add("square-video");
}

function updateLoopMarkers() {
  const duration = Number(elements.practiceVideo.duration);
  const hasDuration = Number.isFinite(duration) && duration > 0;

  if (!hasDuration || !Number.isFinite(state.loopA)) elements.loopMarkerA.classList.add("hidden");
  else {
    elements.loopMarkerA.classList.remove("hidden");
    elements.loopMarkerA.style.left = `${(state.loopA / duration) * 100}%`;
  }

  if (!hasDuration || !Number.isFinite(state.loopB)) elements.loopMarkerB.classList.add("hidden");
  else {
    elements.loopMarkerB.classList.remove("hidden");
    elements.loopMarkerB.style.left = `${(state.loopB / duration) * 100}%`;
  }

  if (!hasDuration || !hasValidLoopRange()) {
    elements.loopTrackSegment.classList.add("hidden");
    elements.loopTrackSegment.style.left = "0%";
    elements.loopTrackSegment.style.width = "0%";
    return;
  }

  elements.loopTrackSegment.classList.remove("hidden");
  elements.loopTrackSegment.style.left = `${(state.loopA / duration) * 100}%`;
  elements.loopTrackSegment.style.width = `${((state.loopB - state.loopA) / duration) * 100}%`;
}

function updateTimeline() {
  const current = elements.practiceVideo.currentTime || 0;
  const duration = elements.practiceVideo.duration || 0;
  elements.timeCurrent.textContent = formatTime(current);
  elements.timeDuration.textContent = formatTime(duration);
  elements.scrubber.max = Number.isFinite(duration) ? String(duration) : "0";
  elements.scrubber.value = String(current);
  updateLoopMarkers();
}

function renderSavedClips() {
  if (!state.clips.length) {
    elements.savedClips.className = "saved-clips empty-state";
    elements.savedClips.textContent = "还没有保存片段。";
    return;
  }

  elements.savedClips.className = "saved-clips";
  elements.savedClips.innerHTML = `<div class="saved-clips-list">${state.clips
    .map((clip) => {
      const isActive = clip.id === state.activeClipId;
      return `
        <article class="saved-clip-item ${isActive ? "active" : ""}" data-clip-id="${clip.id}">
          <div class="saved-clip-topline">
            <strong>${clip.name}</strong>
            ${isActive ? '<span class="saved-clip-badge">当前</span>' : ""}
          </div>
          <div class="saved-clip-meta">${formatTime(clip.start)} - ${formatTime(clip.end)}</div>
          ${clip.note ? `<div class="saved-clip-note">${clip.note}</div>` : ""}
          <div class="saved-clip-actions">
            <button class="secondary-button" type="button" data-action="load">载入</button>
            <button class="secondary-button" type="button" data-action="update">更新</button>
            <button class="text-button" type="button" data-action="delete">删除</button>
          </div>
        </article>`;
    })
    .join("")}</div>`;
}
function updateRecordHint() {
  if (state.cameraPermissionState === "denied") {
    elements.recordHint.textContent = "摄像头权限被拒绝，未进入并排预览。请在浏览器设置里允许前置摄像头。";
    return;
  }
  if (state.parallelMode && shouldBlockParallelRecording()) {
    elements.recordHint.textContent =
      "手机和平板进入并排预览后，必须先横屏才能开始预览；电脑端可直接左右并排预览。";
    return;
  }
  if (state.parallelMode) {
    elements.recordHint.textContent = elements.parallelOriginalVideo.paused
      ? "并排预览已打开。顶部按钮可播放原视频，右侧会持续显示前置摄像头预览。"
      : "并排预览中。当前只保留原视频和前置镜头的实时并排预览，暂时不提供并排录制。";
    return;
  }
  elements.recordHint.textContent = "进入手机全屏并排模式后，只保留原视频和前置镜头的左右并排预览，暂时不提供并排录制与回放。";
}

function updateControlsPanelUI() {
  elements.controlsPanel.classList.toggle("collapsed", state.controlsCollapsed);
  elements.controlsCollapseButton.textContent = state.controlsCollapsed ? "展开控制台" : "收起控制台";
  elements.controlsCollapseButton.setAttribute("aria-expanded", String(!state.controlsCollapsed));
}

function updateControlState() {
  const loopReady = hasValidLoopRange();
  const hasVideo = Boolean(elements.practiceVideo.currentSrc || elements.practiceVideo.src);
  elements.loopRangeLabel.textContent = loopReady
    ? `A ${formatTime(state.loopA)} · B ${formatTime(state.loopB)}`
    : "还没有设置 A/B 区间";
  elements.loopStatusLabel.textContent = state.loopEnabled ? "循环开启" : "循环关闭";
  elements.loopToggleButton.textContent = state.loopEnabled ? "关闭循环" : "启用循环";
  elements.loopToggleButton.classList.toggle("active", state.loopEnabled);
  elements.loopToggleButton.disabled = !loopReady;
  elements.saveClipButton.disabled = !loopReady;
  elements.updateClipButton.disabled = !loopReady || !getActiveClip();
  elements.mirrorButton.classList.toggle("active", state.mirrored);
  elements.mirrorButton.textContent = state.mirrored ? "关闭镜像" : "打开镜像";
  elements.muteToggleButton.classList.toggle("active", state.muted || state.volume === 0);
  elements.muteToggleButton.textContent = state.muted || state.volume === 0 ? "取消静音" : "静音";
  elements.cameraPreviewButton.disabled = !hasVideo;
  updateControlsPanelUI();
}

function updateParallelUI() {
  state.orientationPromptVisible = state.parallelMode && shouldBlockParallelRecording();
  if (state.orientationPromptVisible && !elements.parallelOriginalVideo.paused) {
    elements.parallelOriginalVideo.pause();
  }
  const isPlaying = state.parallelMode && !elements.parallelOriginalVideo.paused && !elements.parallelOriginalVideo.ended;
  const primaryLabel = isPlaying ? "暂停原视频" : "播放原视频";
  const primaryIcon = isPlaying
    ? '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 5h3v14H7zm7 0h3v14h-3z" fill="currentColor"></path></svg>'
    : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6.5v11l9-5.5-9-5.5Z" fill="currentColor"></path></svg>';
  document.body.classList.toggle("parallel-mode-active", state.parallelMode);
  elements.parallelModeRoot.classList.toggle("hidden", !state.parallelMode);
  elements.parallelModeRoot.setAttribute("aria-hidden", String(!state.parallelMode));
  elements.parallelLiveLayout.classList.remove("hidden");
  elements.parallelLiveLayout.setAttribute("aria-hidden", String(!state.parallelMode));
  elements.parallelTopControls.classList.toggle("hidden", !state.parallelMode);
  elements.parallelTopControls.setAttribute("aria-hidden", String(!state.parallelMode));
  elements.parallelPlaybackView.classList.add("hidden");
  elements.parallelPlaybackView.setAttribute("aria-hidden", "true");
  elements.parallelCountdown.classList.add("hidden");
  elements.parallelRendering.classList.add("hidden");
  elements.parallelOrientationPrompt.classList.toggle("hidden", !state.orientationPromptVisible);
  elements.parallelStatusPill.textContent = state.orientationPromptVisible ? "等待横屏" : isPlaying ? "播放中" : "并排预览";
  elements.parallelRecordButton.disabled = !state.parallelMode || state.orientationPromptVisible;
  elements.parallelRecordButton.setAttribute("aria-label", primaryLabel);
  elements.parallelRecordButton.setAttribute("title", primaryLabel);
  elements.parallelRecordButton.innerHTML = primaryIcon;
  elements.parallelPauseButton.classList.add("hidden");
  elements.parallelStopButton.disabled = !state.parallelMode;
  updateRecordHint();
}

async function reopenParallelPreview(startTime = null) {
  state.postRecordingView = "preview";
  state.recordingState = "preview";
  state.countdownValue = null;
  state.recordingRange = getRecordingRange();
  elements.parallelPlaybackVideo.pause();
  elements.parallelPlaybackVideo.currentTime = 0;
  if (Number.isFinite(startTime)) {
    await ensureParallelOriginalVideoReady(startTime);
  } else {
    await ensureParallelOriginalVideoReady(state.recordingRange.start);
  }
  syncParallelPreviewStream();
  updateParallelUI();
}

function revokeCompositeUrl() {
  if (state.compositeVideoUrl) URL.revokeObjectURL(state.compositeVideoUrl);
  state.compositeVideoUrl = "";
  elements.parallelPlaybackVideo.pause();
  elements.parallelPlaybackVideo.removeAttribute("src");
  elements.parallelPlaybackVideo.load();
}

function stopCompositeAnimation() {
  if (state.compositeAnimationFrame) cancelAnimationFrame(state.compositeAnimationFrame);
  state.compositeAnimationFrame = 0;
}

function releaseCompositeResources() {
  stopCompositeAnimation();
  if (state.compositeStream) state.compositeStream.getTracks().forEach((track) => track.stop());
  state.compositeStream = null;
  state.mediaRecorder = null;
  state.recordedChunks = [];
  if (state.parallelAudioSourceNode && state.parallelAudioDestination) {
    try {
      state.parallelAudioSourceNode.disconnect(state.parallelAudioDestination);
    } catch {}
  }
  if (state.parallelAudioDestination) {
    state.parallelAudioDestination.stream.getTracks().forEach((track) => track.stop());
  }
  state.parallelAudioDestination = null;
}

function stopCameraStream() {
  if (!state.cameraStream) return;
  state.cameraStream.getTracks().forEach((track) => track.stop());
  state.cameraStream = null;
  elements.parallelPreviewVideo.srcObject = null;
}

function cancelCountdown() {
  state.countdownToken += 1;
  if (state.countdownTimer) clearTimeout(state.countdownTimer);
  state.countdownTimer = null;
  state.countdownValue = null;
}

function syncParallelPreviewStream() {
  if (!state.cameraStream) return;
  if (elements.parallelPreviewVideo.srcObject !== state.cameraStream) {
    elements.parallelPreviewVideo.srcObject = state.cameraStream;
  }
  elements.parallelPreviewVideo.play().catch(() => undefined);
}

function applyParallelViewport() {
  const viewportWidth = elements.parallelOriginalViewport.clientWidth;
  const viewportHeight = elements.parallelOriginalViewport.clientHeight;
  const videoWidth = elements.parallelOriginalVideo.videoWidth;
  const videoHeight = elements.parallelOriginalVideo.videoHeight;
  const scale = state.videoViewport.zoom === "zoomed" ? 1.85 : 1;
  let offsetX = 0;
  let offsetY = 0;

  if (viewportWidth && viewportHeight && videoWidth && videoHeight) {
    const baseScale = Math.min(viewportWidth / videoWidth, viewportHeight / videoHeight);
    const displayWidth = videoWidth * baseScale * scale;
    const displayHeight = videoHeight * baseScale * scale;
    const maxX = Math.max(0, (displayWidth - viewportWidth) / 2);
    const maxY = Math.max(0, (displayHeight - viewportHeight) / 2);
    state.videoViewport.offsetX = clamp(state.videoViewport.offsetX, -maxX, maxX);
    state.videoViewport.offsetY = clamp(state.videoViewport.offsetY, -maxY, maxY);
    offsetX = state.videoViewport.offsetX;
    offsetY = state.videoViewport.offsetY;
  }

  elements.parallelOriginalShell.style.transform = `translate3d(${offsetX}px, ${offsetY}px, 0) scale(${scale})`;
}

function resetViewport() {
  state.videoViewport = { zoom: "contain", offsetX: 0, offsetY: 0 };
  applyParallelViewport();
}

function applyPlaybackState() {
  applyPreservePitch(elements.practiceVideo);
  applyPreservePitch(elements.parallelOriginalVideo);
  elements.practiceVideo.playbackRate = state.speed;
  elements.practiceVideo.defaultPlaybackRate = state.speed;
  elements.practiceVideo.classList.toggle("mirrored", state.mirrored);
  elements.practiceVideo.volume = state.volume;
  elements.practiceVideo.muted = state.muted;
  elements.parallelOriginalVideo.playbackRate = state.speed;
  elements.parallelOriginalVideo.defaultPlaybackRate = state.speed;
  elements.parallelOriginalVideo.classList.toggle("mirrored", state.mirrored);
  elements.parallelOriginalVideo.volume = 0;
  elements.parallelOriginalVideo.muted = true;
  [...elements.speedGroup.querySelectorAll("[data-speed]")].forEach((button) => {
    button.classList.toggle("active", Number(button.dataset.speed) === state.speed);
  });
  elements.volumeInput.value = String(state.muted ? 0 : state.volume);
  updateLoopMarkers();
  renderSavedClips();
  updateControlState();
  updateParallelUI();
  applyParallelViewport();
}

function syncPracticePositionFromParallel() {
  const currentTime = elements.parallelOriginalVideo.currentTime;
  if (!Number.isFinite(currentTime)) return;
  elements.practiceVideo.currentTime = currentTime;
  updateTimeline();
}

async function waitForVideoMetadata(video) {
  if (video.readyState >= 1 && Number.isFinite(video.duration)) return;
  await new Promise((resolve, reject) => {
    const loaded = () => {
      cleanup();
      resolve();
    };
    const error = () => {
      cleanup();
      reject(new Error("video-metadata-error"));
    };
    const cleanup = () => {
      video.removeEventListener("loadedmetadata", loaded);
      video.removeEventListener("error", error);
    };
    video.addEventListener("loadedmetadata", loaded, { once: true });
    video.addEventListener("error", error, { once: true });
  });
}

async function ensureParallelOriginalVideoReady(startTime) {
  const source = elements.practiceVideo.currentSrc || elements.practiceVideo.src;
  if (!source) return false;
  if (elements.parallelOriginalVideo.src !== source) {
    elements.parallelOriginalVideo.pause();
    elements.parallelOriginalVideo.src = source;
    elements.parallelOriginalVideo.load();
  }
  await waitForVideoMetadata(elements.parallelOriginalVideo);
  elements.parallelOriginalVideo.currentTime = clamp(
    Number.isFinite(startTime) ? startTime : elements.practiceVideo.currentTime || 0,
    0,
    Number.isFinite(elements.parallelOriginalVideo.duration) ? elements.parallelOriginalVideo.duration : Infinity,
  );
  applyPlaybackState();
  return true;
}

function getRecordingRange() {
  const activeClip = getActiveClip();
  if (activeClip) return { start: activeClip.start, end: activeClip.end };
  if (hasValidLoopRange()) return { start: state.loopA, end: state.loopB };
  const duration = elements.practiceVideo.duration;
  return { start: elements.practiceVideo.currentTime || 0, end: Number.isFinite(duration) ? duration : null };
}

function attachVideoSource(src) {
  hardResetParallelState();
  elements.practiceVideo.pause();
  elements.practiceVideo.src = src;
  elements.practiceVideo.load();
  updateView("practice");
  updateSessionMeta();
  clearVideoMessage();
  applyPlaybackState();
}

function hardResetParallelState() {
  cancelCountdown();
  state.abortCompositeRender = true;
  stopCompositeAnimation();
  if (state.mediaRecorder && state.mediaRecorder.state !== "inactive") {
    try {
      state.mediaRecorder.stop();
    } catch {}
  }
  releaseCompositeResources();
  stopCameraStream();
  elements.parallelOriginalVideo.pause();
  elements.parallelPlaybackVideo.pause();
  state.parallelMode = false;
  state.recordingState = "idle";
  state.recordingRange = null;
  state.countdownValue = null;
  state.postRecordingView = "preview";
  state.orientationPromptVisible = false;
  state.compositeAudioMuted = false;
  state.compositeErrorLocked = false;
  state.viewportDrag = null;
  revokeCompositeUrl();
  updateParallelUI();
}

function buildCompositeDownloadName() {
  const rawBase = (state.sourceLabel || "dance-practice")
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/[<>:"/\\|?*\u0000-\u001F]+/g, "-")
    .trim()
    .slice(0, 48);
  const safeBase = rawBase || "dance-practice";
  const stamp = new Date().toISOString().replace(/[:.]/g, "-");
  return `${safeBase}-${stamp}.webm`;
}

function downloadCompositeVideo() {
  if (!state.compositeVideoUrl) {
    showToast("当前还没有可下载的回放。");
    return;
  }
  const link = document.createElement("a");
  link.href = state.compositeVideoUrl;
  link.download = buildCompositeDownloadName();
  document.body.append(link);
  link.click();
  link.remove();
}

function loadVideoFromFile(file) {
  if (!file) return;
  if (state.sourceObjectUrl) URL.revokeObjectURL(state.sourceObjectUrl);
  const objectUrl = URL.createObjectURL(file);
  state.sourceType = "file";
  state.sourceValue = "";
  state.sourceLabel = file.name;
  state.sourceMeta = { name: file.name, size: file.size, lastModified: file.lastModified };
  state.sourceObjectUrl = objectUrl;
  state.videoKey = createVideoKey("file", file.name, state.sourceMeta);
  applySavedVideoState(getSavedVideoState(state.videoKey));
  attachVideoSource(objectUrl);
  showToast("本地视频已载入。");
}

function loadVideoFromUrl(url) {
  const safeUrl = sanitizeUrl(url);
  if (!safeUrl) {
    showToast("请输入有效的视频链接。");
    return;
  }
  state.sourceType = "url";
  state.sourceValue = safeUrl;
  state.sourceLabel = safeUrl;
  state.sourceMeta = null;
  state.videoKey = createVideoKey("url", safeUrl);
  applySavedVideoState(getSavedVideoState(state.videoKey));
  attachVideoSource(safeUrl);
  showToast("视频链接已载入。");
}

function clearLoop() {
  state.loopA = null;
  state.loopB = null;
  state.loopEnabled = false;
  state.activeClipId = null;
  elements.loopHint.textContent = "先在当前时间设置 A 点，再往后设置 B 点，就能进入循环练习。";
  applyPlaybackState();
  persistVideoState();
}

function validateLoop() {
  if (!Number.isFinite(state.loopA) || !Number.isFinite(state.loopB)) {
    showToast("请先设置 A 点和 B 点。");
    return false;
  }
  if (state.loopB <= state.loopA) {
    state.loopEnabled = false;
    elements.loopHint.textContent = "B 点必须在 A 点之后。";
    applyPlaybackState();
    showToast("B 点必须大于 A 点。");
    return false;
  }
  return true;
}

function seekVideo(offsetSeconds) {
  if (!elements.practiceVideo.src) {
    showToast("请先载入视频。");
    return;
  }
  const duration = Number.isFinite(elements.practiceVideo.duration) ? elements.practiceVideo.duration : Infinity;
  elements.practiceVideo.currentTime = Math.min(duration, Math.max(0, elements.practiceVideo.currentTime + offsetSeconds));
  updateTimeline();
}

function setLoopPoint(pointKey) {
  const currentTime = Number(elements.practiceVideo.currentTime.toFixed(2));
  state[pointKey] = currentTime;
  if (pointKey === "loopA") {
    state.loopEnabled = false;
    state.activeClipId = null;
    elements.loopHint.textContent = `A 点已设置到 ${formatTime(currentTime)}，再往后设置 B 点。`;
  } else if (Number.isFinite(state.loopA) && currentTime > state.loopA) {
    state.loopEnabled = true;
    state.activeClipId = null;
    elements.practiceVideo.currentTime = state.loopA;
    elements.loopHint.textContent = `B 点已设置到 ${formatTime(currentTime)}，现在会在 A/B 之间循环。`;
  } else {
    state.loopB = null;
    elements.loopHint.textContent = "B 点必须在 A 点之后。";
    showToast("B 点必须大于 A 点。");
  }
  applyPlaybackState();
  persistVideoState();
}

function buildClipPayload(name, existingId = null) {
  return {
    id: existingId || `clip-${Date.now()}-${Math.random().toString(16).slice(2, 7)}`,
    name,
    start: state.loopA,
    end: state.loopB,
    note: state.notes.trim(),
    createdAt: existingId ? state.clips.find((clip) => clip.id === existingId)?.createdAt || Date.now() : Date.now(),
  };
}

function saveNewClip() {
  if (!validateLoop()) return;
  const proposedName = window.prompt("给这个片段起个名字", state.notes.trim().split("\n")[0]?.slice(0, 12) || `片段 ${state.clips.length + 1}`);
  if (!proposedName) return;
  const clip = buildClipPayload(proposedName.trim() || `片段 ${state.clips.length + 1}`);
  state.clips = [clip, ...state.clips];
  state.activeClipId = clip.id;
  elements.loopHint.textContent = `片段“${clip.name}”已保存。`;
  applyPlaybackState();
  persistVideoState();
  showToast("片段已保存。");
}

function updateActiveClip() {
  if (!validateLoop()) return;
  const clip = getActiveClip();
  if (!clip) {
    showToast("当前没有激活片段。");
    return;
  }
  const proposedName = window.prompt("更新片段名称", clip.name);
  const updated = buildClipPayload(proposedName ? proposedName.trim() || clip.name : clip.name, clip.id);
  state.clips = state.clips.map((entry) => (entry.id === clip.id ? updated : entry));
  elements.loopHint.textContent = `片段“${updated.name}”已更新。`;
  applyPlaybackState();
  persistVideoState();
  showToast("片段已更新。");
}

function loadClip(clipId) {
  const clip = state.clips.find((entry) => entry.id === clipId);
  if (!clip) return;
  state.activeClipId = clip.id;
  state.loopA = clip.start;
  state.loopB = clip.end;
  state.loopEnabled = true;
  if (clip.note) {
    state.notes = clip.note;
    elements.notesInput.value = clip.note;
  }
  elements.practiceVideo.currentTime = clip.start;
  elements.loopHint.textContent = `已载入片段“${clip.name}”。`;
  applyPlaybackState();
  persistVideoState();
}

function deleteClip(clipId) {
  state.clips = state.clips.filter((entry) => entry.id !== clipId);
  if (state.activeClipId === clipId) state.activeClipId = null;
  applyPlaybackState();
  persistVideoState();
  showToast("片段已删除。");
}
async function ensureCameraPreview() {
  if (!navigator.mediaDevices?.getUserMedia) {
    showToast("当前浏览器不支持前置摄像头预览。");
    return false;
  }
  const hasLiveTrack = state.cameraStream?.getVideoTracks().some((track) => track.readyState === "live");
  if (hasLiveTrack) {
    state.cameraPermissionState = "granted";
    syncParallelPreviewStream();
    return true;
  }
  try {
    state.cameraStream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" }, audio: false });
    state.cameraPermissionState = "granted";
    syncParallelPreviewStream();
    return true;
  } catch {
    state.cameraPermissionState = "denied";
    updateParallelUI();
    showToast("无法调用前置摄像头，请检查浏览器权限。");
    return false;
  }
}

async function requestParallelFullscreen() {
  if (!elements.parallelModeRoot.requestFullscreen) {
    showToast("当前浏览器不支持全屏，已使用覆盖层继续。");
    return;
  }
  try {
    if (!document.fullscreenElement) await elements.parallelModeRoot.requestFullscreen();
  } catch {
    showToast("未能进入系统全屏，已继续打开并排模式。");
  }
}

async function buildCompositeAudioTrack() {
  const AudioContextClass = window.AudioContext || window.webkitAudioContext;
  if (!AudioContextClass) return null;
  try {
    if (!state.parallelAudioContext) state.parallelAudioContext = new AudioContextClass();
    if (state.parallelAudioContext.state === "suspended") await state.parallelAudioContext.resume();
    if (!state.parallelAudioSourceNode) {
      state.parallelAudioSourceNode = state.parallelAudioContext.createMediaElementSource(elements.parallelOriginalVideo);
    }
    if (!state.parallelAudioMonitoringConnected) {
      state.parallelAudioSourceNode.connect(state.parallelAudioContext.destination);
      state.parallelAudioMonitoringConnected = true;
    }
    if (state.parallelAudioDestination) {
      try {
        state.parallelAudioSourceNode.disconnect(state.parallelAudioDestination);
      } catch {}
      state.parallelAudioDestination.stream.getTracks().forEach((track) => track.stop());
    }
    state.parallelAudioDestination = state.parallelAudioContext.createMediaStreamDestination();
    state.parallelAudioSourceNode.connect(state.parallelAudioDestination);
    return state.parallelAudioDestination.stream.getAudioTracks()[0] || null;
  } catch (error) {
    console.warn(error);
    return null;
  }
}

function resizeCompositeCanvas() {
  if (!state.compositeCanvas) return;
  const rect = elements.parallelModeStage.getBoundingClientRect();
  const ratio = clamp(window.devicePixelRatio || 1, 1, 2);
  state.compositeCanvas.width = Math.max(720, Math.round((rect.width || 360) * ratio));
  state.compositeCanvas.height = Math.max(1280, Math.round((rect.height || 640) * ratio));
}

function drawVideoFrame(ctx, video, x, y, width, height, { fit = "contain", zoomScale = 1, offsetX = 0, offsetY = 0, mirror = false } = {}) {
  const videoWidth = video.videoWidth;
  const videoHeight = video.videoHeight;
  if (!videoWidth || !videoHeight) {
    ctx.fillStyle = "#020304";
    ctx.fillRect(x, y, width, height);
    return;
  }
  const baseScale = fit === "cover" ? Math.max(width / videoWidth, height / videoHeight) : Math.min(width / videoWidth, height / videoHeight);
  const drawWidth = videoWidth * baseScale * zoomScale;
  const drawHeight = videoHeight * baseScale * zoomScale;
  const centerX = x + width / 2 + offsetX;
  const centerY = y + height / 2 + offsetY;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();
  ctx.fillStyle = "#020304";
  ctx.fillRect(x, y, width, height);
  ctx.translate(centerX, centerY);
  if (mirror) ctx.scale(-1, 1);
  ctx.drawImage(video, -drawWidth / 2, -drawHeight / 2, drawWidth, drawHeight);
  ctx.restore();
}

function drawCompositeFrame() {
  if (!state.compositeContext || !state.parallelMode) return;
  resizeCompositeCanvas();
  const ctx = state.compositeContext;
  const canvas = state.compositeCanvas;
  const leftWidth = Math.round(canvas.width * 0.52);
  const rightWidth = canvas.width - leftWidth;
  const viewportWidth = elements.parallelOriginalViewport.clientWidth || leftWidth;
  const viewportHeight = elements.parallelOriginalViewport.clientHeight || canvas.height;
  const offsetScaleX = leftWidth / viewportWidth;
  const offsetScaleY = canvas.height / viewportHeight;
  const zoomScale = state.videoViewport.zoom === "zoomed" ? 1.85 : 1;

  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = "#050607";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  try {
    drawVideoFrame(ctx, elements.parallelOriginalVideo, 0, 0, leftWidth, canvas.height, {
      fit: "contain",
      zoomScale,
      offsetX: state.videoViewport.offsetX * offsetScaleX,
      offsetY: state.videoViewport.offsetY * offsetScaleY,
      mirror: state.mirrored,
    });
    drawVideoFrame(ctx, elements.parallelPreviewVideo, leftWidth, 0, rightWidth, canvas.height, { fit: "cover" });
    ctx.fillStyle = "rgba(255,255,255,0.08)";
    ctx.fillRect(leftWidth - 1, 0, 2, canvas.height);
  } catch (error) {
    if (!state.compositeErrorLocked) {
      state.compositeErrorLocked = true;
      state.abortCompositeRender = true;
      showToast("当前视频源无法做画面合成，请改用本地文件或支持跨域的视频链接。");
      stopParallelRecording(true);
    }
    console.warn(error);
    return;
  }
  state.compositeAnimationFrame = requestAnimationFrame(drawCompositeFrame);
}

async function createCompositeRecorder() {
  if (!window.MediaRecorder || !HTMLCanvasElement.prototype.captureStream) {
    showToast("当前浏览器不支持合成录制，可预览但无法生成并排回放。");
    return null;
  }
  revokeCompositeUrl();
  releaseCompositeResources();
  state.compositeCanvas = state.compositeCanvas || document.createElement("canvas");
  state.compositeContext = state.compositeCanvas.getContext("2d", { alpha: false });
  resizeCompositeCanvas();
  const videoStream = state.compositeCanvas.captureStream(30);
  const videoTrack = videoStream.getVideoTracks()[0];
  const tracks = videoTrack ? [videoTrack] : [];
  const audioTrack = await buildCompositeAudioTrack();
  state.compositeAudioMuted = !audioTrack;
  if (audioTrack) tracks.push(audioTrack);
  else showToast("当前设备仅支持静音合成回放；老师视频仍会正常外放，但导出的回放不会带原视频音频。");
  state.compositeStream = new MediaStream(tracks);
  const types = ["video/webm;codecs=vp9,opus", "video/webm;codecs=vp8,opus", "video/webm"];
  const supported = types.find((type) => typeof MediaRecorder.isTypeSupported === "function" && MediaRecorder.isTypeSupported(type));
  const recorder = supported ? new MediaRecorder(state.compositeStream, { mimeType: supported }) : new MediaRecorder(state.compositeStream);
  state.recordedChunks = [];
  state.abortCompositeRender = false;
  recorder.addEventListener("dataavailable", (event) => {
    if (event.data && event.data.size > 0) state.recordedChunks.push(event.data);
  });
  recorder.addEventListener("stop", () => {
    const aborted = state.abortCompositeRender;
    const blob = state.recordedChunks.length ? new Blob(state.recordedChunks, { type: recorder.mimeType || "video/webm" }) : null;
    releaseCompositeResources();
    if (aborted || !state.parallelMode) {
      if (state.parallelMode) {
        state.postRecordingView = "preview";
        state.recordingState = "preview";
        updateParallelUI();
      }
      return;
    }
    if (!blob || !blob.size) {
      state.postRecordingView = "preview";
      state.recordingState = "preview";
      updateParallelUI();
      showToast("合成回放生成失败。");
      return;
    }
    state.compositeVideoUrl = URL.createObjectURL(blob);
    elements.parallelPlaybackVideo.src = state.compositeVideoUrl;
    elements.parallelPlaybackVideo.currentTime = 0;
    state.postRecordingView = "playback-fullscreen";
    state.recordingState = "playback";
    updateParallelUI();
    elements.parallelPlaybackVideo.play().catch(() => undefined);
  });
  recorder.addEventListener("error", () => {
    state.abortCompositeRender = true;
    releaseCompositeResources();
    state.postRecordingView = "preview";
    state.recordingState = "preview";
    updateParallelUI();
    showToast("录制链路异常，未能生成合成回放。");
  });
  state.mediaRecorder = recorder;
  return recorder;
}

async function openParallelMode() {
  if (!(elements.practiceVideo.currentSrc || elements.practiceVideo.src)) {
    showToast("请先载入视频。");
    return;
  }
  if (!(await ensureCameraPreview())) return;
  const range = getRecordingRange();
  if (range.end !== null && range.end <= range.start) range.start = 0;
  elements.practiceVideo.pause();
  state.parallelMode = true;
  state.recordingRange = range;
  state.recordingState = "preview";
  state.postRecordingView = "preview";
  resetViewport();
  updateParallelUI();
  syncParallelPreviewStream();
  try {
    await ensureParallelOriginalVideoReady(range.start);
  } catch {
    state.parallelMode = false;
    updateParallelUI();
    showToast("原视频准备失败，暂时无法进入并排模式。");
    return;
  }
  await requestParallelFullscreen();
  if (shouldBlockParallelRecording()) {
    showToast("请先横屏后再开始并排预览。");
  } else {
    await elements.parallelOriginalVideo.play().catch(() => undefined);
    showToast("已进入并排预览。当前只保留并排预览，暂时不提供录制。");
  }
  updateParallelUI();
}

// Recording and composite playback flow is temporarily offline; parallel mode is preview-only for now.

async function closeParallelMode() {
  const currentTime = Number.isFinite(elements.parallelOriginalVideo.currentTime) ? elements.parallelOriginalVideo.currentTime : elements.practiceVideo.currentTime;
  cancelCountdown();
  state.abortCompositeRender = true;
  if (state.mediaRecorder && state.mediaRecorder.state !== "inactive") {
    try {
      state.mediaRecorder.stop();
    } catch {}
  }
  releaseCompositeResources();
  stopCameraStream();
  elements.parallelOriginalVideo.pause();
  elements.parallelPlaybackVideo.pause();
  state.parallelMode = false;
  state.recordingState = "idle";
  state.recordingRange = null;
  state.countdownValue = null;
  state.postRecordingView = "preview";
  state.orientationPromptVisible = false;
  state.viewportDrag = null;
  if (Number.isFinite(currentTime)) {
    elements.practiceVideo.currentTime = currentTime;
    updateTimeline();
  }
  if (document.fullscreenElement && document.exitFullscreen) {
    try {
      await document.exitFullscreen();
    } catch {}
  }
  updateParallelUI();
}

async function toggleParallelPreviewPlayback() {
  if (!state.parallelMode) return;
  if (shouldBlockParallelRecording()) {
    updateParallelUI();
    showToast("请先横屏后再开始并排预览。");
    return;
  }
  if (elements.parallelOriginalVideo.paused || elements.parallelOriginalVideo.ended) {
    if (elements.parallelOriginalVideo.ended) elements.parallelOriginalVideo.currentTime = state.recordingRange?.start || 0;
    await elements.parallelOriginalVideo.play();
  } else {
    elements.parallelOriginalVideo.pause();
  }
  updateParallelUI();
}

function scheduleCountdown(token, value) {
  if (!state.parallelMode || token !== state.countdownToken) return;
  if (value === 0) {
    state.countdownValue = null;
    beginParallelRecording(token).catch(() => {
      state.recordingState = "preview";
      updateParallelUI();
      showToast("开始录制失败。");
    });
    return;
  }
  state.countdownValue = value;
  updateParallelUI();
  state.countdownTimer = setTimeout(() => scheduleCountdown(token, value - 1), 1000);
}

async function startParallelCountdown() {
  if (state.recordingState === "paused") {
    await toggleParallelPause();
    return;
  }
  if (state.recordingState !== "preview") return;
  if (shouldBlockParallelRecording()) {
    updateParallelUI();
    showToast("请先横屏后再开始录制。");
    return;
  }
  if (!(await ensureCameraPreview())) return;
  const range = getRecordingRange();
  if (range.end !== null && range.end <= range.start) {
    showToast("当前区间无效，请重新选择片段或 A/B。");
    return;
  }
  state.recordingRange = range;
  state.postRecordingView = "preview";
  elements.parallelPlaybackVideo.pause();
  cancelCountdown();
  state.recordingState = "countdown";
  const token = ++state.countdownToken;
  updateParallelUI();
  await ensureParallelOriginalVideoReady(range.start);
  scheduleCountdown(token, 3);
}

async function beginParallelRecording(token) {
  if (!state.parallelMode || token !== state.countdownToken) return;
  if (shouldBlockParallelRecording()) {
    state.recordingState = "preview";
    updateParallelUI();
    showToast("请先横屏后再开始录制。");
    return;
  }
  await ensureParallelOriginalVideoReady(state.recordingRange?.start);
  syncParallelPreviewStream();
  state.postRecordingView = "preview";
  const recorder = await createCompositeRecorder();
  if (!recorder) {
    state.recordingState = "preview";
    updateParallelUI();
    return;
  }
  state.compositeErrorLocked = false;
  drawCompositeFrame();
  recorder.start(200);
  state.recordingState = "recording";
  updateParallelUI();
  await elements.parallelOriginalVideo.play();
}

function stopParallelRecording(abandon = false) {
  cancelCountdown();
  syncPracticePositionFromParallel();
  if (!state.mediaRecorder) {
    if (abandon && state.parallelMode) {
      state.recordingState = "preview";
      updateParallelUI();
    }
    return;
  }
  state.abortCompositeRender = abandon;
  state.recordingState = abandon ? "preview" : "rendering";
  updateParallelUI();
  elements.parallelOriginalVideo.pause();
  stopCompositeAnimation();
  try {
    if (state.mediaRecorder.state !== "inactive") state.mediaRecorder.stop();
  } catch {
    state.abortCompositeRender = true;
    releaseCompositeResources();
    state.recordingState = "preview";
    updateParallelUI();
  }
}

async function toggleParallelPause() {
  if (!state.mediaRecorder) return;
  if (state.recordingState === "recording") {
    if (typeof state.mediaRecorder.pause !== "function") {
      showToast("当前浏览器不支持暂停录制。");
      return;
    }
    state.mediaRecorder.pause();
    elements.parallelOriginalVideo.pause();
    state.recordingState = "paused";
    updateParallelUI();
    return;
  }
  if (state.recordingState === "paused") {
    if (typeof state.mediaRecorder.resume !== "function") {
      showToast("当前浏览器不支持继续录制。");
      return;
    }
    if (state.parallelAudioContext?.state === "suspended") await state.parallelAudioContext.resume();
    state.mediaRecorder.resume();
    await elements.parallelOriginalVideo.play();
    state.recordingState = "recording";
    updateParallelUI();
  }
}

async function handleParallelPrimaryAction() {
  if (state.recordingState === "paused") {
    await toggleParallelPause();
    return;
  }
  if (state.recordingState === "playback") {
    await continueParallelRecording();
    return;
  }
  if (state.recordingState === "preview") {
    await startParallelCountdown();
  }
}

async function continueParallelRecording() {
  await reopenParallelPreview();
}
async function toggleVideoPlayback() {
  if (!elements.practiceVideo.src) {
    showToast("请先载入视频。");
    return;
  }
  if (elements.practiceVideo.paused) {
    try {
      await elements.practiceVideo.play();
    } catch {
      showToast("播放被浏览器拦截，请再点一次播放。");
    }
  } else {
    elements.practiceVideo.pause();
  }
}

async function toggleFullscreen() {
  if (!document.fullscreenElement) {
    if (elements.videoStage.requestFullscreen) await elements.videoStage.requestFullscreen();
    else showToast("当前浏览器不支持常规全屏。");
  } else if (document.exitFullscreen) {
    await document.exitFullscreen();
  }
}

function copyNotes() {
  if (!state.notes.trim()) {
    showToast("还没有可复制的笔记。");
    return;
  }
  navigator.clipboard.writeText(state.notes).then(
    () => showToast("笔记已复制。"),
    () => showToast("复制失败，请检查浏览器权限。"),
  );
}

function clickMetronome() {
  if (!state.metronomeAudioContext) {
    const AudioContextClass = window.AudioContext || window.webkitAudioContext;
    if (!AudioContextClass) {
      showToast("当前浏览器不支持节拍器。");
      return;
    }
    state.metronomeAudioContext = new AudioContextClass();
  }
  const ctx = state.metronomeAudioContext;
  const oscillator = ctx.createOscillator();
  const gainNode = ctx.createGain();
  oscillator.type = "triangle";
  oscillator.frequency.value = 1240;
  gainNode.gain.setValueAtTime(0.0001, ctx.currentTime);
  gainNode.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + 0.01);
  gainNode.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.08);
  oscillator.connect(gainNode);
  gainNode.connect(ctx.destination);
  oscillator.start();
  oscillator.stop(ctx.currentTime + 0.09);
}

function resetMetronome() {
  if (state.metronomeTimer) clearInterval(state.metronomeTimer);
  state.metronomeTimer = null;
  state.metronomePlaying = false;
  elements.metronomeToggleButton.textContent = "启动";
}

function startMetronome() {
  resetMetronome();
  clickMetronome();
  state.metronomeTimer = setInterval(clickMetronome, (60 / state.bpm) * 1000);
  state.metronomePlaying = true;
  elements.metronomeToggleButton.textContent = "停止";
}

function bindParallelViewportEvents() {
  elements.parallelOriginalViewport.addEventListener("dblclick", (event) => {
    event.preventDefault();
    if (state.videoViewport.zoom === "contain") state.videoViewport.zoom = "zoomed";
    else state.videoViewport = { zoom: "contain", offsetX: 0, offsetY: 0 };
    applyParallelViewport();
  });

  elements.parallelOriginalViewport.addEventListener("pointerdown", (event) => {
    if (state.videoViewport.zoom !== "zoomed") return;
    state.viewportDrag = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      originX: state.videoViewport.offsetX,
      originY: state.videoViewport.offsetY,
    };
    elements.parallelOriginalViewport.setPointerCapture(event.pointerId);
  });

  elements.parallelOriginalViewport.addEventListener("pointermove", (event) => {
    if (!state.viewportDrag || state.viewportDrag.pointerId !== event.pointerId) return;
    state.videoViewport.offsetX = state.viewportDrag.originX + (event.clientX - state.viewportDrag.startX);
    state.videoViewport.offsetY = state.viewportDrag.originY + (event.clientY - state.viewportDrag.startY);
    applyParallelViewport();
  });

  const release = (event) => {
    if (!state.viewportDrag || state.viewportDrag.pointerId !== event.pointerId) return;
    if (elements.parallelOriginalViewport.hasPointerCapture(event.pointerId)) {
      elements.parallelOriginalViewport.releasePointerCapture(event.pointerId);
    }
    state.viewportDrag = null;
  };
  elements.parallelOriginalViewport.addEventListener("pointerup", release);
  elements.parallelOriginalViewport.addEventListener("pointercancel", release);
}

function bindEvents() {
  elements.brandButton.addEventListener("click", () => {
    if (state.parallelMode) closeParallelMode().catch(() => undefined);
    updateView("home");
  });
  elements.homeButton.addEventListener("click", () => {
    if (state.parallelMode) closeParallelMode().catch(() => undefined);
    updateView("home");
  });
  elements.fileInput.addEventListener("change", (event) => {
    const [file] = event.target.files || [];
    if (file) loadVideoFromFile(file);
  });
  elements.loadUrlButton.addEventListener("click", () => loadVideoFromUrl(elements.urlInput.value));
  elements.urlInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") loadVideoFromUrl(elements.urlInput.value);
  });
  elements.playToggleButton.addEventListener("click", toggleVideoPlayback);
  elements.practiceVideo.addEventListener("click", toggleVideoPlayback);
  elements.jumpBackFiveButton.addEventListener("click", () => seekVideo(-5));
  elements.jumpBackTwoButton.addEventListener("click", () => seekVideo(-2));
  elements.jumpForwardTwoButton.addEventListener("click", () => seekVideo(2));
  elements.jumpForwardFiveButton.addEventListener("click", () => seekVideo(5));

  elements.practiceVideo.addEventListener("play", () => {
    elements.playToggleButton.textContent = "暂停";
  });
  elements.practiceVideo.addEventListener("pause", () => {
    elements.playToggleButton.textContent = "播放";
  });
  elements.practiceVideo.addEventListener("loadedmetadata", () => {
    updateVideoAspect();
    updateTimeline();
    clearVideoMessage();
    applyPlaybackState();
  });
  elements.practiceVideo.addEventListener("timeupdate", () => {
    updateTimeline();
    if (state.loopEnabled && validateLoop() && elements.practiceVideo.currentTime >= state.loopB) {
      elements.practiceVideo.currentTime = state.loopA;
      if (elements.practiceVideo.paused) elements.practiceVideo.play().catch(() => undefined);
    }
  });
  elements.practiceVideo.addEventListener("error", () => {
    showVideoMessage("视频加载失败。请检查链接是否允许访问，或改用本地上传。");
    showToast("视频加载失败。");
  });
  elements.scrubber.addEventListener("input", (event) => {
    const nextTime = Number(event.target.value);
    if (Number.isFinite(nextTime)) elements.practiceVideo.currentTime = nextTime;
  });

  elements.speedGroup.addEventListener("click", (event) => {
    const button = event.target.closest("[data-speed]");
    if (!button) return;
    state.speed = Number(button.dataset.speed);
    applyPlaybackState();
    persistVideoState();
  });
  elements.mirrorButton.addEventListener("click", () => {
    state.mirrored = !state.mirrored;
    applyPlaybackState();
    persistVideoState();
  });
  elements.muteToggleButton.addEventListener("click", () => {
    state.muted = !state.muted;
    if (!state.muted && state.volume === 0) state.volume = 0.6;
    applyPlaybackState();
    persistVideoState();
  });
  elements.volumeInput.addEventListener("input", (event) => {
    state.volume = clamp(Number(event.target.value) || 0, 0, 1);
    state.muted = state.volume === 0;
    applyPlaybackState();
    persistVideoState();
  });
  elements.fullscreenButton.addEventListener("click", () => {
    toggleFullscreen().catch(() => showToast("切换全屏失败。"));
  });
  document.addEventListener("fullscreenchange", () => {
    elements.fullscreenButton.textContent = document.fullscreenElement ? "退出全屏" : "全屏";
  });

  elements.setPointAButton.addEventListener("click", () => setLoopPoint("loopA"));
  elements.setPointBButton.addEventListener("click", () => setLoopPoint("loopB"));
  elements.loopToggleButton.addEventListener("click", () => {
    if (!validateLoop()) return;
    state.loopEnabled = !state.loopEnabled;
    elements.loopHint.textContent = state.loopEnabled ? "A/B 循环已开启。" : "A/B 循环已关闭，区间仍然保留。";
    applyPlaybackState();
    persistVideoState();
  });
  elements.clearLoopButton.addEventListener("click", clearLoop);
  elements.saveClipButton.addEventListener("click", saveNewClip);
  elements.updateClipButton.addEventListener("click", updateActiveClip);
  elements.savedClips.addEventListener("click", (event) => {
    const action = event.target.closest("[data-action]");
    const item = event.target.closest("[data-clip-id]");
    if (!action || !item) return;
    const clipId = item.dataset.clipId;
    if (action.dataset.action === "load") return loadClip(clipId);
    if (action.dataset.action === "update") {
      state.activeClipId = clipId;
      return updateActiveClip();
    }
    if (action.dataset.action === "delete") deleteClip(clipId);
  });

  elements.bpmInput.addEventListener("change", (event) => {
    state.bpm = clamp(Number(event.target.value) || 96, 40, 240);
    elements.bpmInput.value = String(state.bpm);
    if (state.metronomePlaying) {
      resetMetronome();
      startMetronome();
    }
    persistVideoState();
  });
  elements.metronomeToggleButton.addEventListener("click", () => {
    if (state.metronomePlaying) resetMetronome();
    else startMetronome();
  });
  elements.notesInput.addEventListener("input", (event) => {
    state.notes = event.target.value;
    persistVideoState();
  });
  elements.copyNotesButton.addEventListener("click", copyNotes);
  elements.controlsCollapseButton.addEventListener("click", () => {
    state.controlsCollapsed = !state.controlsCollapsed;
    updateControlsPanelUI();
  });

  elements.cameraPreviewButton.addEventListener("click", () => openParallelMode().catch(() => showToast("并排预览打开失败。")));
  elements.parallelRecordButton.addEventListener("click", () => toggleParallelPreviewPlayback().catch(() => showToast("切换原视频播放失败。")));
  elements.parallelStopButton.addEventListener("click", () => closeParallelMode().catch(() => showToast("退出并排预览失败。")));

  elements.parallelOriginalVideo.addEventListener("timeupdate", () => {
    if (!state.parallelMode) return;
    syncPracticePositionFromParallel();
    updateParallelUI();
  });
  elements.parallelOriginalVideo.addEventListener("ended", () => {
    updateParallelUI();
  });
  elements.parallelOriginalVideo.addEventListener("play", updateParallelUI);
  elements.parallelOriginalVideo.addEventListener("pause", updateParallelUI);

  window.addEventListener("resize", () => {
    applyParallelViewport();
    updateParallelUI();
  });
  window.addEventListener("beforeunload", () => {
    resetMetronome();
    hardResetParallelState();
    if (state.sourceObjectUrl) URL.revokeObjectURL(state.sourceObjectUrl);
  });

  bindParallelViewportEvents();
}

function init() {
  bindEvents();
  updateView("home");
  updateSessionMeta();
  applyPlaybackState();
  updateParallelUI();
}

init();
