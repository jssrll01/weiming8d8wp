const mods = import.meta.glob('./parts/zh.*.js', { eager: true });
export default Object.assign({}, ...Object.values(mods).map((m) => m.default));
