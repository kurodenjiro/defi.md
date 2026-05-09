const manifest = (() => {
function __memo(fn) {
	let value;
	return () => value ??= (value = fn());
}

return {
	appDir: "_app",
	appPath: "_app",
	assets: new Set(["favicon.svg","robots.txt"]),
	mimeTypes: {".svg":"image/svg+xml",".txt":"text/plain"},
	_: {
		client: {start:"_app/immutable/entry/start.BjNG4w-9.js",app:"_app/immutable/entry/app.vxVPw0mN.js",imports:["_app/immutable/entry/start.BjNG4w-9.js","_app/immutable/chunks/DF4YQPBj.js","_app/immutable/chunks/B-6-4p41.js","_app/immutable/chunks/DryiEZtn.js","_app/immutable/entry/app.vxVPw0mN.js","_app/immutable/chunks/B0BvW1x3.js","_app/immutable/chunks/B-6-4p41.js","_app/immutable/chunks/DryiEZtn.js","_app/immutable/chunks/Cfug8aQt.js"],stylesheets:[],fonts:[],uses_env_dynamic_public:false},
		nodes: [
			__memo(() => import('./chunks/0-SsUc-j6J.js')),
			__memo(() => import('./chunks/1-BUcZsuCM.js')),
			__memo(() => import('./chunks/2-BJqVTsIh.js')),
			__memo(() => import('./chunks/3-BxW47kPV.js')),
			__memo(() => import('./chunks/4-BVfqSrY2.js')),
			__memo(() => import('./chunks/5-BIkPJzQD.js'))
		],
		remotes: {
			
		},
		routes: [
			{
				id: "/",
				pattern: /^\/$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 2 },
				endpoint: null
			},
			{
				id: "/api/apy",
				pattern: /^\/api\/apy\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./chunks/_server.ts-B449e5S-.js'))
			},
			{
				id: "/api/chat",
				pattern: /^\/api\/chat\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./chunks/_server.ts-BGY17w_Z.js'))
			},
			{
				id: "/api/codegen",
				pattern: /^\/api\/codegen\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./chunks/_server.ts-DneolSNW.js'))
			},
			{
				id: "/api/deploy",
				pattern: /^\/api\/deploy\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./chunks/_server.ts-B9RF6AzA.js'))
			},
			{
				id: "/api/stake",
				pattern: /^\/api\/stake\/?$/,
				params: [],
				page: null,
				endpoint: __memo(() => import('./chunks/_server.ts-DKP_iYvu.js'))
			},
			{
				id: "/editor",
				pattern: /^\/editor\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 3 },
				endpoint: null
			},
			{
				id: "/editor/contracts",
				pattern: /^\/editor\/contracts\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 4 },
				endpoint: null
			},
			{
				id: "/profile",
				pattern: /^\/profile\/?$/,
				params: [],
				page: { layouts: [0,], errors: [1,], leaf: 5 },
				endpoint: null
			}
		],
		prerendered_routes: new Set([]),
		matchers: async () => {
			
			return {  };
		},
		server_assets: {}
	}
}
})();

const prerendered = new Set([]);

const base = "";

export { base, manifest, prerendered };
//# sourceMappingURL=manifest.js.map
