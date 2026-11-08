const ts = require('typescript');
module.exports = function(source) {
  if (this.resourcePath.endsWith('.css')) {
    const prefix = this.resourcePath.replace(/[^a-z0-9]/gi, '_') + '_';
    const names = {};
    const css = this.resourcePath.endsWith('.module.css') ? source.replace(/\.([a-zA-Z_][\w-]*)/g, (_, name) => { names[name] = prefix + name; return '.' + prefix + name; }) : source;
    return 'const style=document.createElement("style");style.textContent=' + JSON.stringify(css) + ';document.head.append(style);export default ' + JSON.stringify(names) + ';';
  }
  return ts.transpileModule(source, { compilerOptions: { target: ts.ScriptTarget.ES2022, module: ts.ModuleKind.ESNext, jsx: ts.JsxEmit.ReactJSX, esModuleInterop: true } }).outputText;
};

