import { gearAlbums } from './gear-gallery-data.js';

const photoRoot = '/images/gear-gallery/';
const stylesheet = new URL('./gear-gallery.css', import.meta.url).href;
const filters = [
  ['all', '全部'], ['mirrorless', '微单'], ['dslr', '数码单反'], ['film', '胶片相机'], ['lens', '镜头'],
];

class GearGallery extends HTMLElement {
  static observedAttributes = ['hidden'];

  attributeChangedCallback() {
    if (this.hidden && this.dialog?.open) this.dialog.close();
  }

  connectedCallback() {
    if (this.shadowRoot) return;
    const view = this.attachShadow({ mode: 'open' });
    view.innerHTML = `
      <link rel="stylesheet" href="${stylesheet}">
      <section aria-labelledby="photo-heading">
        <header class="gallery-header">
          <div>
            <h2 id="photo-heading">器材实拍</h2>
            <p>按型号浏览机身、拨盘、取景器和镜头。预约请前往可租器材。</p>
          </div>
          <label class="album-search">
            <span>搜索实拍型号</span>
            <input class="photo-search" type="search" placeholder="例如 Nikon 或 X-T4">
          </label>
        </header>
        <div class="filter-bar">
          <div class="album-filters" role="group" aria-label="图鉴分类"></div>
          <p class="album-total" aria-live="polite"></p>
        </div>
        <div class="albums"></div>
        <p class="empty" hidden>没有匹配的型号，试试其他品牌或关键词。</p>
      </section>
      <dialog aria-labelledby="album-title">
        <div class="lightbox">
          <header class="lightbox-header">
            <h3 id="album-title"></h3>
            <button class="round close" type="button" aria-label="关闭相册" autofocus>×</button>
          </header>
          <figure>
            <button class="photo-zoom" type="button" aria-label="放大照片" aria-pressed="false">
              <img class="hero-photo" draggable="false" decoding="async" alt="">
            </button>
            <figcaption><span class="angle"></span><span class="count" aria-live="polite"></span></figcaption>
            <button class="round prev" type="button" aria-label="上一张">‹</button>
            <button class="round next" type="button" aria-label="下一张">›</button>
          </figure>
          <div class="thumbs" role="group" aria-label="照片角度"></div>
          <p class="credits"><a class="source" target="_blank" rel="noopener noreferrer"></a><a class="license" target="_blank" rel="noopener noreferrer"></a></p>
        </div>
      </dialog>`;

    this.category = 'all';
    this.dialog = view.querySelector('dialog');
    this.search = view.querySelector('.photo-search');
    this.zoom = view.querySelector('.photo-zoom');
    this.albumCards = gearAlbums.map(album => ({ album, card: this.makeCard(album) }));
    this.filterButtons = filters.map(([value, label]) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.textContent = label;
      button.addEventListener('click', () => {
        this.category = value;
        this.updateResults();
      });
      return button;
    });
    view.querySelector('.album-filters').append(...this.filterButtons);
    view.querySelector('.albums').append(...this.albumCards.map(({ card }) => card));
    this.search.addEventListener('input', () => this.updateResults());
    this.updateResults();

    view.querySelector('.close').addEventListener('click', () => this.dialog.close());
    view.querySelector('.prev').addEventListener('click', () => this.move(-1));
    view.querySelector('.next').addEventListener('click', () => this.move(1));
    this.zoom.addEventListener('click', () => this.setZoom(this.zoom.getAttribute('aria-pressed') !== 'true'));
    this.dialog.addEventListener('click', event => {
      if (event.target === this.dialog) this.dialog.close();
    });
    this.dialog.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
      event.preventDefault();
      this.move(event.key === 'ArrowLeft' ? -1 : 1);
    });
    let touchStart;
    let dragStart;
    this.zoom.addEventListener('pointerdown', event => {
      if (event.pointerType !== 'mouse' || event.button !== 0 || this.zoom.getAttribute('aria-pressed') === 'true') return;
      dragStart = event.clientX;
      this.zoom.setPointerCapture(event.pointerId);
    });
    this.zoom.addEventListener('pointercancel', () => { dragStart = undefined; });
    this.zoom.addEventListener('pointerup', event => {
      if (dragStart == null) return;
      const dx = event.clientX - dragStart;
      dragStart = undefined;
      if (Math.abs(dx) < 42) return;
      this.move(dx < 0 ? 1 : -1);
      const skipDragClick = e => e.stopImmediatePropagation();
      this.zoom.addEventListener('click', skipDragClick, { once: true, capture: true });
      setTimeout(() => this.zoom.removeEventListener('click', skipDragClick, true), 0);
    });
    this.zoom.addEventListener('touchstart', event => {
      if (event.touches.length !== 1 || this.zoom.getAttribute('aria-pressed') === 'true') return;
      touchStart = event.touches[0];
    }, { passive: true });
    this.zoom.addEventListener('touchcancel', () => { touchStart = undefined; });
    this.zoom.addEventListener('touchend', event => {
      if (!touchStart) return;
      const end = event.changedTouches[0];
      const horizontal = end.clientX - touchStart.clientX;
      const vertical = end.clientY - touchStart.clientY;
      touchStart = undefined;
      if (Math.abs(horizontal) > 45 && Math.abs(horizontal) > Math.abs(vertical) * 1.4) {
        event.preventDefault();
        this.move(horizontal > 0 ? -1 : 1);
      }
    });
  }

  updateResults() {
    const normalized = text => text.toLowerCase().replace(/[^\p{L}\p{N}]/gu, '').replace(/α/g, 'a');
    const query = normalized(this.search.value);
    let models = 0;
    let photos = 0;
    for (const { album, card } of this.albumCards) {
      const visible = (this.category === 'all' || this.category === album.category)
        && normalized(album.name).includes(query);
      card.hidden = !visible;
      if (visible) {
        models += 1;
        photos += album.photos.length;
      }
    }
    this.filterButtons.forEach((button, index) => {
      button.setAttribute('aria-pressed', String(filters[index][0] === this.category));
    });
    this.shadowRoot.querySelector('.album-total').textContent = `${models} 款器材 · ${photos} 张照片`;
    this.shadowRoot.querySelector('.empty').hidden = models > 0;
  }

  makeCard(album) {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = 'card';
    card.setAttribute('aria-haspopup', 'dialog');
    // Keep tap-to-open on touch. A pointer can preview the other angles without opening the lightbox.
    const collage = document.createElement('span');
    collage.className = 'collage';
    const preview = this.makeThumb(album.photos[0].file);
    preview.className = 'album-cover';
    const film = document.createElement('span');
    film.className = 'film-strip';
    const angles = album.photos.slice(0, 3);
    const tiles = angles.map(({ file }) => this.makeThumb(file));
    const label = document.createElement('span');
    label.className = 'angle-label';
    let active = -1;
    function previewAngle(index) {
      if (active === index) return;
      active = index;
      const photo = angles[index];
      preview.srcset = `${photoRoot}${photo.file}-thumb.webp 1x, ${photoRoot}${photo.file}.webp 2x`;
      preview.src = tiles[index].src;
      label.textContent = photo.angle;
      tiles.forEach((tile, i) => tile.classList.toggle('current', i === index));
    }
    film.append(...tiles, label);
    collage.append(preview, film);
    previewAngle(0);
    tiles.forEach((tile, i) => tile.addEventListener('pointerenter', event => {
      if (event.pointerType === 'mouse') previewAngle(i);
    }));
    card.addEventListener('pointerleave', () => previewAngle(0));
    card.addEventListener('keydown', event => {
      if (!['ArrowLeft','ArrowRight'].includes(event.key)) return;
      event.preventDefault();
      previewAngle((active + (event.key === 'ArrowLeft' ? -1 : 1) + angles.length) % angles.length);
    });
    card.setAttribute('aria-label', `${album.name}，查看 ${album.photos.length} 张实拍`);
    const caption = document.createElement('span');
    caption.className = 'card-caption';
    const name = document.createElement('strong');
    name.textContent = album.name;
    const count = document.createElement('small');
    count.textContent = `${album.photos.length} 张实拍`;
    caption.append(name, count);
    card.append(collage, caption);
    card.addEventListener('click', () => this.openAlbum(album, active));
    return card;
  }

  makeThumb(file) {
    const image = new Image();
    image.loading = 'lazy';
    image.decoding = 'async';
    image.alt = '';
    image.src = `${photoRoot}${file}-thumb.webp`;
    return image;
  }

  openAlbum(album, index = 0) {
    this.album = album;
    this.dialog.querySelector('h3').textContent = album.name;
    this.thumbnailButtons = album.photos.map((photo, index) => {
      const button = document.createElement('button');
      button.type = 'button';
      button.setAttribute('aria-label', `${index + 1} · ${photo.angle}`);
      button.append(this.makeThumb(photo.file));
      button.addEventListener('click', () => this.showPhoto(index));
      return button;
    });
    this.dialog.querySelector('.thumbs').replaceChildren(...this.thumbnailButtons);
    this.showPhoto(index);
    this.dialog.showModal();
  }

  setZoom(zoomed) {
    this.zoom.setAttribute('aria-pressed', String(zoomed));
    this.zoom.setAttribute('aria-label', zoomed ? '缩小照片' : '放大照片');
  }

  move(offset) {
    const length = this.album.photos.length;
    this.showPhoto((this.photoIndex + offset + length) % length);
  }

  showPhoto(index) {
    this.setZoom(false);
    this.photoIndex = index;
    const photo = this.album.photos[index];
    const image = this.zoom.querySelector('img');
    image.src = `${photoRoot}${photo.file}-thumb.webp`;
    image.alt = `${this.album.name} · ${photo.angle}`;
    const fullPhoto = new Image();
    fullPhoto.src = `${photoRoot}${photo.file}.webp`;
    fullPhoto.decode().then(() => {
      if (this.album.photos[this.photoIndex] === photo) image.src = fullPhoto.src;
    }).catch(() => {});
    this.dialog.querySelector('.angle').textContent = photo.angle;
    this.dialog.querySelector('.count').textContent = `${index + 1} / ${this.album.photos.length}`;
    const source = this.dialog.querySelector('.source');
    source.href = photo.source;
    source.textContent = `照片来源 · ${photo.author}`;
    const license = this.dialog.querySelector('.license');
    license.href = photo.licenseUrl;
    license.textContent = `${photo.license} · 尺寸调整`;
    this.thumbnailButtons.forEach((button, number) => {
      if (index === number) button.setAttribute('aria-current', 'true');
      else button.removeAttribute('aria-current');
    });
  }
}

customElements.define('gear-gallery', GearGallery);
