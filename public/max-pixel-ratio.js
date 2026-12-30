/**
 * Performance optimization for low-end devices.
 *
 * A laptop could have 4k resolution with retina display, but it's not necessary to render at that resolution.
 * Lower back down to desktop resolution.
 */
AFRAME.registerComponent('pixel-ratio', {
    schema: { type: 'number', default: 1 },
    update: function () {
        const renderer = this.el.sceneEl.renderer;
        const old = renderer.getPixelRatio();
        if (renderer && old !== this.data) {
            console.log(`UPDATING PIXEL RATIO from ${old} to ${this.data}`);
            renderer.setPixelRatio(this.data);
        }
    },
});
