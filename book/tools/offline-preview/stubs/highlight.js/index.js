// TEST STUB ONLY
const esc=s=>s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');
module.exports={getLanguage:()=>({}),highlight:(code)=>({value:esc(code).replace(/^(\s*\/\/.*)$/gm,'<span class="hljs-comment">$1</span>').replace(/\b(const|function|return|null)\b/g,'<span class="hljs-keyword">$1</span>').replace(/(`[^`]*`)/g,'<span class="hljs-string">$1</span>')})};
