import {
  BG_FS,
  BG_VS,
  compileProgram,
  DUST_FS,
  DUST_VS,
  LETTER_FS,
  LETTER_VS,
  PAGE_FS,
  PAGE_VS,
  PANEL_FS,
  PANEL_VS,
  POST_FS,
  POST_VS,
} from './introShaders3D';

export interface ScenePrograms {
  bg: WebGLProgram;
  page: WebGLProgram;
  letter: WebGLProgram;
  panel: WebGLProgram;
  dust: WebGLProgram;
  post: WebGLProgram;
  bgLoc: {
    pos: number;
    res: WebGLUniformLocation | null;
    time: WebGLUniformLocation | null;
    climax: WebGLUniformLocation | null;
    light: WebGLUniformLocation | null;
    mobile: WebGLUniformLocation | null;
  };
  pageLoc: {
    uv: number;
    vp: WebGLUniformLocation | null;
    flip: WebGLUniformLocation | null;
    pageW: WebGLUniformLocation | null;
    pageH: WebGLUniformLocation | null;
    zBase: WebGLUniformLocation | null;
    tex: WebGLUniformLocation | null;
    alpha: WebGLUniformLocation | null;
    light: WebGLUniformLocation | null;
    isBase: WebGLUniformLocation | null;
  };
  letterLoc: {
    pos: number;
    normal: number;
    uv: number;
    face: number;
    letter: number;
    vp: WebGLUniformLocation | null;
    scale: WebGLUniformLocation | null;
    tex0: WebGLUniformLocation | null;
    tex1: WebGLUniformLocation | null;
    tex2: WebGLUniformLocation | null;
    tex3: WebGLUniformLocation | null;
    solidMix: WebGLUniformLocation | null;
    alpha: WebGLUniformLocation | null;
    camPos: WebGLUniformLocation | null;
    sweepX: WebGLUniformLocation | null;
    time: WebGLUniformLocation | null;
    light: WebGLUniformLocation | null;
    isFrame: WebGLUniformLocation | null;
  };
  panelLoc: {
    uv: number;
    vp: WebGLUniformLocation | null;
    center: WebGLUniformLocation | null;
    size: WebGLUniformLocation | null;
    rot: WebGLUniformLocation | null;
    tex: WebGLUniformLocation | null;
    alpha: WebGLUniformLocation | null;
  };
  dustLoc: {
    pos: number;
    size: number;
    phase: number;
    vp: WebGLUniformLocation | null;
    time: WebGLUniformLocation | null;
    dpr: WebGLUniformLocation | null;
    fade: WebGLUniformLocation | null;
    light: WebGLUniformLocation | null;
  };
  postLoc: {
    pos: number;
    scene: WebGLUniformLocation | null;
    texel: WebGLUniformLocation | null;
    time: WebGLUniformLocation | null;
    bloom: WebGLUniformLocation | null;
    light: WebGLUniformLocation | null;
  };
  dispose: () => void;
}

export function createScenePrograms(gl: WebGLRenderingContext): ScenePrograms | null {
  const bg = compileProgram(gl, BG_VS, BG_FS);
  const page = compileProgram(gl, PAGE_VS, PAGE_FS);
  const letter = compileProgram(gl, LETTER_VS, LETTER_FS);
  const panel = compileProgram(gl, PANEL_VS, PANEL_FS);
  const dust = compileProgram(gl, DUST_VS, DUST_FS);
  const post = compileProgram(gl, POST_VS, POST_FS);
  if (!bg || !page || !letter || !panel || !dust || !post) return null;

  return {
    bg,
    page,
    letter,
    panel,
    dust,
    post,
    bgLoc: {
      pos: gl.getAttribLocation(bg, 'a_pos'),
      res: gl.getUniformLocation(bg, 'u_res'),
      time: gl.getUniformLocation(bg, 'u_time'),
      climax: gl.getUniformLocation(bg, 'u_climax'),
      light: gl.getUniformLocation(bg, 'u_light'),
      mobile: gl.getUniformLocation(bg, 'u_mobile'),
    },
    pageLoc: {
      uv: gl.getAttribLocation(page, 'a_uv'),
      vp: gl.getUniformLocation(page, 'u_vp'),
      flip: gl.getUniformLocation(page, 'u_flip'),
      pageW: gl.getUniformLocation(page, 'u_pageW'),
      pageH: gl.getUniformLocation(page, 'u_pageH'),
      zBase: gl.getUniformLocation(page, 'u_zBase'),
      tex: gl.getUniformLocation(page, 'u_tex'),
      alpha: gl.getUniformLocation(page, 'u_alpha'),
      light: gl.getUniformLocation(page, 'u_light'),
      isBase: gl.getUniformLocation(page, 'u_isBase'),
    },
    letterLoc: {
      pos: gl.getAttribLocation(letter, 'a_pos'),
      normal: gl.getAttribLocation(letter, 'a_normal'),
      uv: gl.getAttribLocation(letter, 'a_uv'),
      face: gl.getAttribLocation(letter, 'a_face'),
      letter: gl.getAttribLocation(letter, 'a_letter'),
      vp: gl.getUniformLocation(letter, 'u_vp'),
      scale: gl.getUniformLocation(letter, 'u_scale'),
      tex0: gl.getUniformLocation(letter, 'u_tex0'),
      tex1: gl.getUniformLocation(letter, 'u_tex1'),
      tex2: gl.getUniformLocation(letter, 'u_tex2'),
      tex3: gl.getUniformLocation(letter, 'u_tex3'),
      solidMix: gl.getUniformLocation(letter, 'u_solidMix'),
      alpha: gl.getUniformLocation(letter, 'u_alpha'),
      camPos: gl.getUniformLocation(letter, 'u_camPos'),
      sweepX: gl.getUniformLocation(letter, 'u_sweepX'),
      time: gl.getUniformLocation(letter, 'u_time'),
      light: gl.getUniformLocation(letter, 'u_light'),
      isFrame: gl.getUniformLocation(letter, 'u_isFrame'),
    },
    panelLoc: {
      uv: gl.getAttribLocation(panel, 'a_uv'),
      vp: gl.getUniformLocation(panel, 'u_vp'),
      center: gl.getUniformLocation(panel, 'u_center'),
      size: gl.getUniformLocation(panel, 'u_size'),
      rot: gl.getUniformLocation(panel, 'u_rot'),
      tex: gl.getUniformLocation(panel, 'u_tex'),
      alpha: gl.getUniformLocation(panel, 'u_alpha'),
    },
    dustLoc: {
      pos: gl.getAttribLocation(dust, 'a_pos'),
      size: gl.getAttribLocation(dust, 'a_size'),
      phase: gl.getAttribLocation(dust, 'a_phase'),
      vp: gl.getUniformLocation(dust, 'u_vp'),
      time: gl.getUniformLocation(dust, 'u_time'),
      dpr: gl.getUniformLocation(dust, 'u_dpr'),
      fade: gl.getUniformLocation(dust, 'u_fade'),
      light: gl.getUniformLocation(dust, 'u_light'),
    },
    postLoc: {
      pos: gl.getAttribLocation(post, 'a_pos'),
      scene: gl.getUniformLocation(post, 'u_scene'),
      texel: gl.getUniformLocation(post, 'u_texel'),
      time: gl.getUniformLocation(post, 'u_time'),
      bloom: gl.getUniformLocation(post, 'u_bloom'),
      light: gl.getUniformLocation(post, 'u_light'),
    },
    dispose: () => {
      if (gl.isContextLost()) return;
      gl.deleteProgram(bg);
      gl.deleteProgram(page);
      gl.deleteProgram(letter);
      gl.deleteProgram(panel);
      gl.deleteProgram(dust);
      gl.deleteProgram(post);
    },
  };
}

export interface BloomFbo {
  fbo: WebGLFramebuffer;
  tex: WebGLTexture;
  ready: () => boolean;
  resize: (pw: number, ph: number) => void;
  dispose: () => void;
}

export function createBloomFbo(gl: WebGLRenderingContext): BloomFbo {
  const fbo = gl.createFramebuffer()!;
  const tex = gl.createTexture()!;
  const depth = gl.createRenderbuffer()!;
  let isReady = false;

  return {
    fbo,
    tex,
    ready: () => isReady,
    resize: (pw: number, ph: number) => {
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, pw, ph, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

      gl.bindRenderbuffer(gl.RENDERBUFFER, depth);
      gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, pw, ph);

      gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
      gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);
      gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, depth);
      isReady = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    },
    dispose: () => {
      if (gl.isContextLost()) return;
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(tex);
      gl.deleteRenderbuffer(depth);
    },
  };
}
