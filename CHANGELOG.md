# Changelog

## [1.11.1](https://github.com/fran2889/flix-monkey/compare/v1.11.0...v1.11.1) (2027-01-01)


### Bug Fixes

* constrain license header year range ([#440](https://github.com/fran2889/flix-monkey/issues/440)) ([7c95187](https://github.com/fran2889/flix-monkey/commit/7c951871aeb738d245432213ebf8db5b2cd37265))

## [1.11.0](https://github.com/fran2889/flix-monkey/compare/v1.10.0...v1.11.0) (2026-12-29)


### Features

* update extension icon ([#430](https://github.com/fran2889/flix-monkey/issues/430)) ([bcdd365](https://github.com/fran2889/flix-monkey/commit/bcdd3655052ef5dc9f7b548a9325d88f137b37a6))


### Bug Fixes

* **ui:** right-align rating badges in right corners ([#436](https://github.com/fran2889/flix-monkey/issues/436)) ([01bdf19](https://github.com/fran2889/flix-monkey/commit/01bdf1970302a59df68b4efc31ccb0f1148bff90))

## [1.10.0](https://github.com/fran2889/flix-monkey/compare/v1.9.0...v1.10.0) (2026-12-27)


### Features

* **core:** centralize same-title lookups and refreshes ([#404](https://github.com/fran2889/flix-monkey/issues/404)) ([69ec870](https://github.com/fran2889/flix-monkey/commit/69ec870a4246d02e885f7b1b4707906394b9b068))
* harden external domain allowlist ([#412](https://github.com/fran2889/flix-monkey/issues/412)) ([45a77f8](https://github.com/fran2889/flix-monkey/commit/45a77f85d60a919a492740c244cc504f1661868a))
* validate IMDb IDs at every boundary ([#414](https://github.com/fran2889/flix-monkey/issues/414)) ([1f7a891](https://github.com/fran2889/flix-monkey/commit/1f7a8916c8ac23421c09a74a5ad27f96441e9e42))


### Bug Fixes

* **cache:** reject unrated cache downgrades ([#410](https://github.com/fran2889/flix-monkey/issues/410)) ([34038d3](https://github.com/fran2889/flix-monkey/commit/34038d3ae258b8920cdddb081b2ac689907062be))
* **core:** redact API keys from logged request URLs ([#411](https://github.com/fran2889/flix-monkey/issues/411)) ([81797e1](https://github.com/fran2889/flix-monkey/commit/81797e12e55d58fbd08739ef72bfbb8c62588c44))
* **migrations:** make extension migrations retry-safe and idempotent ([#413](https://github.com/fran2889/flix-monkey/issues/413)) ([ab009b3](https://github.com/fran2889/flix-monkey/commit/ab009b399e22becd248077718b4d7c8d057c06ae))
* **surfaces:** parse HBO Max labels with promotional suffixes ([#429](https://github.com/fran2889/flix-monkey/issues/429)) ([b74b973](https://github.com/fran2889/flix-monkey/commit/b74b973d9049c0155419e079638180db5abb8689))
* **ui:** mask API key fields in settings ([#415](https://github.com/fran2889/flix-monkey/issues/415)) ([4813ebc](https://github.com/fran2889/flix-monkey/commit/4813ebc0a4fbdc9b2d1c94b077b2cb93fcd7e9f9))
* **ui:** strengthen secret field masking ([#424](https://github.com/fran2889/flix-monkey/issues/424)) ([a4220f6](https://github.com/fran2889/flix-monkey/commit/a4220f64f609f45faa8b0c8ee31b2cc4a41ff1b5))

## [1.9.0](https://github.com/fran2889/flix-monkey/compare/v1.8.1...v1.9.0) (2026-12-03)


### Features

* **cache:** preserve cached IMDb IDs when clearing the cache ([#292](https://github.com/fran2889/flix-monkey/issues/292)) ([8c8bf4a](https://github.com/fran2889/flix-monkey/commit/8c8bf4a14e6df5ee9fd1c060b876e273836fe25f))


### Bug Fixes

* **api:** treat XMDB details 404 as not found ([#371](https://github.com/fran2889/flix-monkey/issues/371)) ([8f06231](https://github.com/fran2889/flix-monkey/commit/8f06231ca3e4cf809f3725070a3ef05fa896329b))
* **cache:** prevent abandoned lookups from overwriting cached ratings ([#309](https://github.com/fran2889/flix-monkey/issues/309)) ([8d7c2a7](https://github.com/fran2889/flix-monkey/commit/8d7c2a71b0bf7ad8a6e6898d89ab98f3a878cb43))
* **core:** make disabled-provider reads side-effect free ([#353](https://github.com/fran2889/flix-monkey/issues/353)) ([a83f2f6](https://github.com/fran2889/flix-monkey/commit/a83f2f6b6abd021a8c82c37c7f9e1bb81d46aebd))

## [1.8.1](https://github.com/fran2889/flix-monkey/compare/v1.8.0...v1.8.1) (2026-11-13)


### Bug Fixes

* **services:** run on the redirected HBO Max host ([#290](https://github.com/fran2889/flix-monkey/issues/290)) ([8170cdd](https://github.com/fran2889/flix-monkey/commit/8170cddd069578c61c323b2e8f70375e494fc7ef))

## [1.8.0](https://github.com/fran2889/flix-monkey/compare/v1.7.0...v1.8.0) (2026-11-11)


### Features

* **core:** normalize absent values to undefined and fix rating and expiry fallbacks ([#217](https://github.com/fran2889/flix-monkey/issues/217)) ([c9adb03](https://github.com/fran2889/flix-monkey/commit/c9adb038da3e032364032a3bfe97992d37e99cac))
* **surfaces:** show ratings on Netflix More Like This tiles ([#281](https://github.com/fran2889/flix-monkey/issues/281)) ([70abbda](https://github.com/fran2889/flix-monkey/commit/70abbdac15e60a4506ecef7e9356d2ccf9557bd2))


### Bug Fixes

* **api:** accept TV movies and specials in Agregarr search ([#278](https://github.com/fran2889/flix-monkey/issues/278)) ([483f8fd](https://github.com/fran2889/flix-monkey/commit/483f8fd1cb37d9a49664a600e0c98513475fc0a7))
* **api:** log provider misses consistently ([#279](https://github.com/fran2889/flix-monkey/issues/279)) ([45888ae](https://github.com/fran2889/flix-monkey/commit/45888ae3e3118b71bcef9f8b4c7125c58110e984))
* **core:** clear the inflight timeout after each lookup ([#242](https://github.com/fran2889/flix-monkey/issues/242)) ([999a93c](https://github.com/fran2889/flix-monkey/commit/999a93c9d578c41f0555abb1917108552fae879e))
* remove blank line left by license header stripping ([#249](https://github.com/fran2889/flix-monkey/issues/249)) ([a9fa1f0](https://github.com/fran2889/flix-monkey/commit/a9fa1f030fe624752f5b37bd9972dcba8d40b2a3))


### Performance Improvements

* **test:** run unit and UI suites in vmThreads ([#247](https://github.com/fran2889/flix-monkey/issues/247)) ([6b30492](https://github.com/fran2889/flix-monkey/commit/6b3049205af4dab0368f83ff99cea02588830f46))

## [1.7.0](https://github.com/fran2889/flix-monkey/compare/v1.6.1...v1.7.0) (2026-10-08)


### Features

* add comprehensive JSDoc documentation and centralized type system ([#210](https://github.com/fran2889/flix-monkey/issues/210)) ([f441790](https://github.com/fran2889/flix-monkey/commit/f441790981b8b469901bfbf953d6d7681a58124a))
* add IMDb ID override feature ([#195](https://github.com/fran2889/flix-monkey/issues/195)) ([ca80538](https://github.com/fran2889/flix-monkey/commit/ca8053802029b02cf45ca433e67064c47c68f17c))
* **cache:** reuse imdbId when refreshing cache ([#190](https://github.com/fran2889/flix-monkey/issues/190)) ([769c9c2](https://github.com/fran2889/flix-monkey/commit/769c9c2b81a02329a087f175deecfac2318667eb))


### Bug Fixes

* **scripts:** tighten lint and format patterns to match project file types ([#208](https://github.com/fran2889/flix-monkey/issues/208)) ([226366d](https://github.com/fran2889/flix-monkey/commit/226366dd6084c9abec8497ec209a80614f9fa6e4))
* **ui:** style loading badge and link it to IMDb search ([#203](https://github.com/fran2889/flix-monkey/issues/203)) ([bfb1eee](https://github.com/fran2889/flix-monkey/commit/bfb1eeebd8df3481a2ac5f17a7600b2a81c37e1b))

## [1.6.1](https://github.com/fran2889/flix-monkey/compare/v1.6.0...v1.6.1) (2026-09-17)


### Bug Fixes

* **firefox:** fix settings bottom margin ([#191](https://github.com/fran2889/flix-monkey/issues/191)) ([61dc5b9](https://github.com/fran2889/flix-monkey/commit/61dc5b949e9688efa67adc2a3be698c8a6f7e3fb))

## [1.6.0](https://github.com/fran2889/flix-monkey/compare/v1.5.3...v1.6.0) (2026-09-14)


### Features

* **settings:** auto-save on change, remove success message and tab refresh ([#172](https://github.com/fran2889/flix-monkey/issues/172)) ([70aa261](https://github.com/fran2889/flix-monkey/commit/70aa26112f0b42153ab2d1877865f71ac3fa5050))
* **storage:** add data migrations ([#164](https://github.com/fran2889/flix-monkey/issues/164)) ([41fb3b6](https://github.com/fran2889/flix-monkey/commit/41fb3b6535d66d98d368d3422693968f3d5df74f))
* update settings UI design ([#175](https://github.com/fran2889/flix-monkey/issues/175)) ([eeb3f41](https://github.com/fran2889/flix-monkey/commit/eeb3f41b9c31cba29ecbf04652ff1f143c54ef91))


### Bug Fixes

* **settings-view:** add modal styles and injection test ([#180](https://github.com/fran2889/flix-monkey/issues/180)) ([33e14ca](https://github.com/fran2889/flix-monkey/commit/33e14ca364286124d36e224c2c63ce8f7c43fb06))

## [1.5.3](https://github.com/fran2889/flix-monkey/compare/v1.5.2...v1.5.3) (2026-08-15)


### Bug Fixes

* separate npm and display name ([#162](https://github.com/fran2889/flix-monkey/issues/162)) ([fc3cd80](https://github.com/fran2889/flix-monkey/commit/fc3cd808afd32e24a97b975ae329475da77a42b4))

## [1.5.2](https://github.com/fran2889/flix-monkey/compare/v1.5.1...v1.5.2) (2026-08-13)


### Bug Fixes

* add transparency to icon image ([#160](https://github.com/fran2889/flix-monkey/issues/160)) ([03ac536](https://github.com/fran2889/flix-monkey/commit/03ac53639ad44ccd5dc2fb3ad3766b89131a5d49))

## [1.5.1](https://github.com/fran2889/flix-monkey/compare/v1.5.0...v1.5.1) (2026-08-09)


### Bug Fixes

* **cache:** encode unicode title keys ([#148](https://github.com/fran2889/flix-monkey/issues/148)) ([bd8dd90](https://github.com/fran2889/flix-monkey/commit/bd8dd909d1fbf620591325458f2d79eeec19510e))
* **logging:** include title in diagnostics ([#153](https://github.com/fran2889/flix-monkey/issues/153)) ([d3f39d8](https://github.com/fran2889/flix-monkey/commit/d3f39d8d9538fa68780d7674e2aedeae44a0c768))
* **surfaces:** restore Disney Plus title prefixes ([#151](https://github.com/fran2889/flix-monkey/issues/151)) ([7a1f361](https://github.com/fran2889/flix-monkey/commit/7a1f36108f808b1d651c09d97d5e13872fd1467f))
* **surfaces:** support Disney+ Continue Watching cards ([#149](https://github.com/fran2889/flix-monkey/issues/149)) ([d82df00](https://github.com/fran2889/flix-monkey/commit/d82df0079a1fa73d0d5bca2f35c7544a89aecd93))
* **surfaces:** support HBO Just Added tiles ([#150](https://github.com/fran2889/flix-monkey/issues/150)) ([372f749](https://github.com/fran2889/flix-monkey/commit/372f749611ede33d80333d551fe7e8cbf4be49bf))
* **surfaces:** support HBO search tile metadata ([#154](https://github.com/fran2889/flix-monkey/issues/154)) ([20dfc41](https://github.com/fran2889/flix-monkey/commit/20dfc41159a7fc02e210c3fa549bfe83b6aed28e))

## [1.5.0](https://github.com/fran2889/flix-monkey/compare/v1.4.1...v1.5.0) (2026-08-08)


### Features

* **fade:** expose fade overrides on Disney+ and HBO Max title cards ([#139](https://github.com/fran2889/flix-monkey/issues/139)) ([780c3d7](https://github.com/fran2889/flix-monkey/commit/780c3d714896fb7b02178e1abbedc27c81698d12))
* **services:** add disney plus support ([#136](https://github.com/fran2889/flix-monkey/issues/136)) ([590b094](https://github.com/fran2889/flix-monkey/commit/590b094ffe72a66b21aab2729c32236965161c53))
* **services:** add HBO Max support ([#128](https://github.com/fran2889/flix-monkey/issues/128)) ([02fd747](https://github.com/fran2889/flix-monkey/commit/02fd74721439f99ee18809046b27495befc212c8))

## [1.4.1](https://github.com/fran2889/flix-monkey/compare/v1.4.0...v1.4.1) (2026-08-03)


### Bug Fixes

* **api-clients:** restore IMDb suggestions for Agregarr ([#127](https://github.com/fran2889/flix-monkey/issues/127)) ([f79e291](https://github.com/fran2889/flix-monkey/commit/f79e29139e33d78e8baa3880441bc59378f73265))
* **surfaces:** support new Netflix browse cards ([#126](https://github.com/fran2889/flix-monkey/issues/126)) ([21dfc31](https://github.com/fran2889/flix-monkey/commit/21dfc31fa182422b7f0850cf1f96860cec475fa7))

## [1.4.0](https://github.com/fran2889/flix-monkey/compare/v1.3.0...v1.4.0) (2026-07-11)


### Features

* improve settings labels/tooltips and ratings UI grouping ([#105](https://github.com/fran2889/flix-monkey/issues/105)) ([6704540](https://github.com/fran2889/flix-monkey/commit/67045403da3f7d7876e35548220383ce0422dd9e))
* **overlay:** add apiTitle (year) to IMDb tooltip with multi-line format ([#103](https://github.com/fran2889/flix-monkey/issues/103)) ([4cccd59](https://github.com/fran2889/flix-monkey/commit/4cccd59afaed434451d37ac30e726e7f5a83b714))
* **overlay:** add threshold-based gradient text color to ratings ([#102](https://github.com/fran2889/flix-monkey/issues/102)) ([27da7be](https://github.com/fran2889/flix-monkey/commit/27da7be3090d4ca78cae8f392f5fc4c4eddb2bba))
* remove deprecated IMDb API Dev provider ([#106](https://github.com/fran2889/flix-monkey/issues/106)) ([586b0c0](https://github.com/fran2889/flix-monkey/commit/586b0c0574f77b4bd27921dfbb485bead0070196))
* **store:** add workflow to update store descriptions ([#98](https://github.com/fran2889/flix-monkey/issues/98)) ([31d2386](https://github.com/fran2889/flix-monkey/commit/31d2386be1c1e2c4acc3c261bba965a07c43d6fb))

## [1.3.0](https://github.com/fran2889/flix-monkey/compare/v1.2.0...v1.3.0) (2026-07-05)


### Features

* **api-clients:** replace IMDb suggestions API with FM-DB for Agregarr client ([#90](https://github.com/fran2889/flix-monkey/issues/90)) ([e0afb4d](https://github.com/fran2889/flix-monkey/commit/e0afb4de65da1bc6beb747e87f9f17dacca84c2f))
* **overlay:** add IMDb vote count to tooltip ([#93](https://github.com/fran2889/flix-monkey/issues/93)) ([7663342](https://github.com/fran2889/flix-monkey/commit/7663342b9b48d53d11079abdfd089012a20d4e5c))

### Bug Fixes

* **options:** fix webextension options close ([#88](https://github.com/fran2889/flix-monkey/issues/88)) ([174a953](https://github.com/fran2889/flix-monkey/commit/174a953830668b32c957a1b4176bf152cc5bfd33))

## [1.2.0](https://github.com/fran2889/flix-monkey/compare/v1.1.1...v1.2.0) (2026-07-01)


### Features

* add Agregarr as default ratings provider ([#35](https://github.com/fran2889/flix-monkey/issues/35)) ([d1f9b68](https://github.com/fran2889/flix-monkey/commit/d1f9b688196f75a3354540fbfc380b5da9d8d340))
* add structured error logging ([#42](https://github.com/fran2889/flix-monkey/issues/42)) ([23683e8](https://github.com/fran2889/flix-monkey/commit/23683e8c97e713b3bb3cbb20d7d546ae03135820))
* **config:** enable debug logging by default ([#37](https://github.com/fran2889/flix-monkey/issues/37)) ([bd81fce](https://github.com/fran2889/flix-monkey/commit/bd81fce212b6a1f1408c98e235e03562ff91afdd))
* **config:** reduce default overlay clutter ([#85](https://github.com/fran2889/flix-monkey/issues/85)) ([9c4c0eb](https://github.com/fran2889/flix-monkey/commit/9c4c0eb3d6aa4cd38ef297d8b42d1b9638333e57))
* **overlay:** add per-title fade toggle to mini preview ([#73](https://github.com/fran2889/flix-monkey/issues/73)) ([e6ba2ce](https://github.com/fran2889/flix-monkey/commit/e6ba2ce09b84bed459b92767dd9f1f3fa6d6a538))

### Bug Fixes

* **api-clients:** guard against disable() between search and getDetails ([#55](https://github.com/fran2889/flix-monkey/issues/55)) ([455f492](https://github.com/fran2889/flix-monkey/commit/455f492eb4d95e078b8050e2c78b007832965e6a))
* **api-clients:** guard null element in parseRatings ([#47](https://github.com/fran2889/flix-monkey/issues/47)) ([a206ae8](https://github.com/fran2889/flix-monkey/commit/a206ae8658dadd824413d34f3070df3339c420c9))
* **app:** guard document.contains before overlay injection ([#48](https://github.com/fran2889/flix-monkey/issues/48)) ([16f041d](https://github.com/fran2889/flix-monkey/commit/16f041dd1ca10614db22e9398cfbd8320d0b8bb8))
* **config:** enforce config defaults, normalize boolean reads, guard unknown keys ([#52](https://github.com/fran2889/flix-monkey/issues/52)) ([688d9bb](https://github.com/fran2889/flix-monkey/commit/688d9bba4b7e6cc9658026f53f5c45e15ae30910))
* **config:** guarantee numeric return from getInt and getFloat ([#45](https://github.com/fran2889/flix-monkey/issues/45)) ([b60bd8f](https://github.com/fran2889/flix-monkey/commit/b60bd8f69c1544f59d7702fb51106de69d3d3440))
* **css:** fix CSS issues across overlay and settings UI ([#83](https://github.com/fran2889/flix-monkey/issues/83)) ([c2e0157](https://github.com/fran2889/flix-monkey/commit/c2e0157950aff78d4b0fff51b13e0d6e01e01606))
* **logger:** normalize debug flag to handle string "true" from userscript host ([#49](https://github.com/fran2889/flix-monkey/issues/49)) ([1efba98](https://github.com/fran2889/flix-monkey/commit/1efba988afcf06e5f2ea1e691455821e6433f1c9))
* **modal:** defer DOM attachment from constructor to open() ([#64](https://github.com/fran2889/flix-monkey/issues/64)) ([b2f9228](https://github.com/fran2889/flix-monkey/commit/b2f9228c026348ba7931c9e16c5fe596cd399eea))
* **overlay:** use != null checks to preserve zero ratings ([#46](https://github.com/fran2889/flix-monkey/issues/46)) ([1ff2243](https://github.com/fran2889/flix-monkey/commit/1ff2243e469d05b0ced64321a86d8db72933cea3))
* **platform:** align storageGet contract to return null for missing keys ([#56](https://github.com/fran2889/flix-monkey/issues/56)) ([7734951](https://github.com/fran2889/flix-monkey/commit/7734951740484ad1a6946c378f8158f66d7c51ab))
* **request-queue:** re-read storage before claiming timeslot on no-wait path ([#43](https://github.com/fran2889/flix-monkey/issues/43)) ([d8f7359](https://github.com/fran2889/flix-monkey/commit/d8f735920dad6842ca51b55040334f06da82e003))
* **settings-ui:** show error feedback when clearCache or resetClients fails ([#63](https://github.com/fran2889/flix-monkey/issues/63)) ([67a7a4c](https://github.com/fran2889/flix-monkey/commit/67a7a4cda4428e9231dff97502df0828bf4e3eea))
* **utils:** guard window existence in runIdle ([#60](https://github.com/fran2889/flix-monkey/issues/60)) ([88bfb74](https://github.com/fran2889/flix-monkey/commit/88bfb74c4272b68da3629c3b84fb8f76c6588acb))
* **webextension:** clear httpFetch timeout after race settles ([#61](https://github.com/fran2889/flix-monkey/issues/61)) ([6e17224](https://github.com/fran2889/flix-monkey/commit/6e172244b65918e8efc3fae4ceecd47056450a73))

## [1.1.1](https://github.com/fran2889/flix-monkey/compare/v1.1.0...v1.1.1) (2026-06-22)


### Bug Fixes

* publish releases via draft to attach assets before publishing ([#30](https://github.com/fran2889/flix-monkey/issues/30)) ([62f6f9c](https://github.com/fran2889/flix-monkey/commit/62f6f9c7ea67cc1e173de8bb1dd88cafbb38b9dc))

## [1.1.0](https://github.com/fran2889/flix-monkey/compare/v1.0.1...v1.1.0) (2026-06-22)


### Features

* redesign options UI for compact layout ([#22](https://github.com/fran2889/flix-monkey/issues/22)) ([d476bb8](https://github.com/fran2889/flix-monkey/commit/d476bb8eb841cc3a95bdd1fe1fb6f34cb33c6d3b))
* add Title.type field ([#13](https://github.com/fran2889/flix-monkey/issues/13)) ([eec6f72](https://github.com/fran2889/flix-monkey/commit/eec6f72349a4f4c47c5c0cecb7eb639a6f2fb6ed))

### Bug Fixes

* fix IMDBAPI rate limit ([#13](https://github.com/fran2889/flix-monkey/issues/13)) ([eec6f72](https://github.com/fran2889/flix-monkey/commit/eec6f72349a4f4c47c5c0cecb7eb639a6f2fb6ed))
* stop caching not-found results from disabled clients and API errors ([99beded](https://github.com/fran2889/flix-monkey/commit/99bededd3c088e6ac0bb4035fbd7bc4f3ba02a19))
* **ui:** drop broken confirm dialogs and redundant menu items ([#28](https://github.com/fran2889/flix-monkey/issues/28)) ([09c8364](https://github.com/fran2889/flix-monkey/commit/09c8364b4212d5b874aaf0cc1c07eddd1aaadcf4))

## [1.0.1](https://github.com/fran2889/flix-monkey/compare/FlixMonkey-v1.0.0...FlixMonkey-v1.0.1) (2026-06-14)


### Bug Fixes

* **firefox:** add required data_collection_permissions to gecko manifest ([ca22789](https://github.com/fran2889/flix-monkey/commit/ca22789))

## [1.0.0](https://github.com/fran2889/flix-monkey/releases/tag/flixmonkey-v1.0.0) (2026-06-14)


### Features

* **core:** overlay IMDb, Rotten Tomatoes, and Metacritic rating badges directly on Netflix thumbnails and banners ([188e8ba](https://github.com/fran2889/flix-monkey/commit/188e8ba), [abe3107](https://github.com/fran2889/flix-monkey/commit/abe3107))
* **surfaces:** rating overlays on all major Netflix UI surfaces: browse rows, search results, hover cards, info modals, and Top 10 badges ([8901e14](https://github.com/fran2889/flix-monkey/commit/8901e14), [25dcaa9](https://github.com/fran2889/flix-monkey/commit/25dcaa9))
* **surfaces:** add support for ratings on Netflix search result gallery items ([8901e14](https://github.com/fran2889/flix-monkey/commit/8901e14))
* **overlay:** loading badge displayed while ratings are being fetched ([e49d952](https://github.com/fran2889/flix-monkey/commit/e49d952))
* **overlay:** low-rated titles are visually dimmed on browse and search surfaces ([5801d47](https://github.com/fran2889/flix-monkey/commit/5801d47))
* **api-clients:** XMDb, OMDb, and IMDb API Dev clients ([55d58a0](https://github.com/fran2889/flix-monkey/commit/55d58a0), [de05390](https://github.com/fran2889/flix-monkey/commit/de05390))
* **api-manager:** persistent circuit breaker disables consistently failing API endpoints to avoid redundant requests ([cb30b95](https://github.com/fran2889/flix-monkey/commit/cb30b95))
* **request-queue:** rate-limited request queue with cross-tab synchronization via shared storage ([52c6317](https://github.com/fran2889/flix-monkey/commit/52c6317))
* **cache:** per-item cache storage ([0fef9b8](https://github.com/fran2889/flix-monkey/commit/0fef9b8))
* **targets:** distributed as a Tampermonkey/Violentmonkey/Greasemonkey userscript, a Firefox MV3 extension, and a Chrome MV3 extension ([34fdca4](https://github.com/fran2889/flix-monkey/commit/34fdca4))
* **settings-ui:** unified settings panel with validation and save functionality, shared across all three targets ([84e8be9](https://github.com/fran2889/flix-monkey/commit/84e8be9))
* **options:** extension options page closes and reloads open Netflix tabs after saving ([eab404e](https://github.com/fran2889/flix-monkey/commit/eab404e))
* **modal:** settings modal with full keyboard accessibility and ARIA roles ([bfbc532](https://github.com/fran2889/flix-monkey/commit/bfbc532))
* **logger:** centralized logger with configurable debug level ([7e4ea73](https://github.com/fran2889/flix-monkey/commit/7e4ea73), [a1aad3c](https://github.com/fran2889/flix-monkey/commit/a1aad3c))
* **overlay:** prevent click-through on RT and MC rating elements ([25dcaa9](https://github.com/fran2889/flix-monkey/commit/25dcaa9))
