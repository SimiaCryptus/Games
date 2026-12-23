window.__unlighthouse_payload = {
  reports: [
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '6666cd',
        url: 'https://games.cognotik.com/',
        $url: 'https://games.cognotik.com/',
        path: '/',
        definition: { name: '_index', path: '/' },
      },
      reportId: '6666cd',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/',
      artifactUrl: '/reports',
      tasksTime: { inspectHtmlTask: 1797678950821, runLighthouseTask: 1797678953011 },
      seo: {
        favicon: 'favicon-32.png',
        og: {
          title: 'Cognotik Games — Original Browser Games',
          description:
            'An interactive 3D arcade of original browser games — puzzles, strategy, and arcade toys grown out of mathematical ideas. Pick one and play; it all runs in your browser.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 3,
        externalLinks: 4,
        htmlSize: 24664,
        description:
          'Cognotik Games — an interactive 3D arcade of original browser games. Puzzles, strategy, and arcade toys built on mathematical ideas. No installs, no accounts; everything runs in your browser.',
        title: 'Cognotik Games — Interactive 3D Browser Arcade',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 0.96 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:15:55.039Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0.001 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-BUTTON',
                    path: '1,HTML,1,BODY,3,HEADER,2,BUTTON',
                    selector: 'body.no-webgl > header.arcade-nav > button#openLibraryBtn',
                    boundingRect: {
                      top: 10,
                      bottom: 44,
                      left: 119,
                      right: 219,
                      width: 100,
                      height: 34,
                    },
                    snippet:
                      '<button type="button" class="nav-pill nav-pill-accent" id="openLibraryBtn">',
                    nodeLabel: '▦\nAll Games',
                  },
                  score: 0.0008648046688587052,
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1671.85,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0008648046688587052,
            numericUnit: 'unitless',
            displayValue: '0.001',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0008648046688587052,
                  newEngineResult: {
                    cumulativeLayoutShift: 0.0008648046688587052,
                    cumulativeLayoutShiftMainFrame: 0.0008648046688587052,
                  },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.93,
            scoreDisplayMode: 'numeric',
            numericValue: 1671.85,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 7.5,
            numericUnit: 'millisecond',
            displayValue: '10 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 65,
            numericUnit: 'millisecond',
            displayValue: '70 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 0.86,
            scoreDisplayMode: 'numeric',
            numericValue: 4185.579000000001,
            numericUnit: 'millisecond',
            displayValue: '4.2 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3000,
              items: [
                {
                  timing: 375,
                  timestamp: 1113937180436,
                  data: 'reports/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 750,
                  timestamp: 1113937555436,
                  data: 'reports/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1125,
                  timestamp: 1113937930436,
                  data: 'reports/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1500,
                  timestamp: 1113938305436,
                  data: 'reports/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1875,
                  timestamp: 1113938680436,
                  data: 'reports/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2250,
                  timestamp: 1113939055436,
                  data: 'reports/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2625,
                  timestamp: 1113939430436,
                  data: 'reports/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3000,
                  timestamp: 1113939805436,
                  data: 'reports/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 2251.6468573162733,
            numericUnit: 'millisecond',
            displayValue: '2.3 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'Browser errors were logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 0,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/three/three.module.js',
                    urlProvider: 'network',
                    line: 26146,
                    column: 14,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/three/three.module.js',
                    urlProvider: 'network',
                    line: 26146,
                    column: 14,
                  },
                },
                {
                  source: 'console.error',
                  description: 'THREE.WebGLRenderer: Error creating WebGL context.',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/three/three.module.js',
                    urlProvider: 'network',
                    line: 25795,
                    column: 14,
                  },
                },
              ],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 0.99,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '6e525e',
        url: 'https://games.cognotik.com/companion/',
        $url: 'https://games.cognotik.com/companion/',
        path: '/companion/',
        definition: { name: 'companion', path: '/companion/' },
      },
      reportId: '6e525e',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion',
      artifactUrl: '/reports/companion',
      tasksTime: { inspectHtmlTask: 1797678950935, runLighthouseTask: 1797678953035 },
      seo: {
        favicon: '../icon.png',
        og: {
          title: 'All Project Pages — Cognotik Games',
          description:
            'Standalone landing pages for every project in Cognotik Games — full overviews, narrated demo series, demonstration videos, and direct links to play.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 45,
        htmlSize: 28279,
        description:
          'Standalone landing pages for every project in Cognotik Games — full overviews, narrated demo series, demonstration videos, and direct links to play.',
        title: 'All Project Pages — Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 0.98 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:15:55.068Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: null,
            scoreDisplayMode: 'notApplicable',
            metricSavings: { CLS: 0 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1695.0620000000001,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'unitless',
            displayValue: '0',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0,
                  newEngineResult: { cumulativeLayoutShift: 0, cumulativeLayoutShiftMainFrame: 0 },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.92,
            scoreDisplayMode: 'numeric',
            numericValue: 1695.0620000000001,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1695.0620000000004,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3179,
              items: [
                {
                  timing: 397,
                  timestamp: 1113937242297,
                  data: 'reports/companion/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 795,
                  timestamp: 1113937639672,
                  data: 'reports/companion/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1192,
                  timestamp: 1113938037047,
                  data: 'reports/companion/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1590,
                  timestamp: 1113938434422,
                  data: 'reports/companion/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1987,
                  timestamp: 1113938831797,
                  data: 'reports/companion/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2384,
                  timestamp: 1113939229172,
                  data: 'reports/companion/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2782,
                  timestamp: 1113939626547,
                  data: 'reports/companion/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3179,
                  timestamp: 1113940023922,
                  data: 'reports/companion/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1935.3293240912435,
            numericUnit: 'millisecond',
            displayValue: '1.9 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements are not in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 0,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: '1-0-H3',
                    path: '1,HTML,1,BODY,3,MAIN,3,DIV,0,A,0,DIV,1,H3',
                    selector: 'div.hub-grid > a.hub-card > div.hub-card-top > h3',
                    boundingRect: {
                      top: 312,
                      bottom: 338,
                      left: 99,
                      right: 249,
                      width: 151,
                      height: 26,
                    },
                    snippet: '<h3>',
                    nodeLabel: 'The Arcade of Life',
                    explanation: 'Fix any of the following:\n  Heading order invalid',
                  },
                },
              ],
              debugData: {
                type: 'debugdata',
                impact: 'moderate',
                tags: ['cat.semantics', 'best-practice'],
              },
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 0.99,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '07ebe9',
        url: 'https://games.cognotik.com/companion/0x800/video.html',
        $url: 'https://games.cognotik.com/companion/0x800/video.html',
        path: '/companion/0x800/video.html',
        definition: { name: 'companion-0x800-slug', path: '/companion/0x800/video.html' },
      },
      reportId: '07ebe9',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/0x800/video',
      artifactUrl: '/reports/companion/0x800/video',
      tasksTime: { inspectHtmlTask: 1797678951115, runLighthouseTask: 1797678953068 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: '0x800 — Video Demonstration · Cognotik Games',
          description:
            'Slide numbered tiles in six directions across a honeycomb board, merging matching pairs to double their value. Climb a clean, repeating number ladder—1, 2, 4, 8, 10, 20—all the way to the golden 800 tile.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 23,
        htmlSize: 11108,
        description:
          'Slide numbered tiles in six directions across a honeycomb board, merging matching pairs to double their value. Climb a clean, repeating number ladder—1, 2, 4, 8, 10, 20—all the way to the golden 800 tile.',
        title: '0x800 — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:15:55.108Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: null,
            scoreDisplayMode: 'notApplicable',
            metricSavings: { CLS: 0 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1695.828,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'unitless',
            displayValue: '0',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0,
                  newEngineResult: { cumulativeLayoutShift: 0, cumulativeLayoutShiftMainFrame: 0 },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.92,
            scoreDisplayMode: 'numeric',
            numericValue: 1695.828,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1695.828,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3079,
              items: [
                {
                  timing: 385,
                  timestamp: 1113937239368,
                  data: 'reports/companion/0x800/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 770,
                  timestamp: 1113937624243,
                  data: 'reports/companion/0x800/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1155,
                  timestamp: 1113938009118,
                  data: 'reports/companion/0x800/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1540,
                  timestamp: 1113938393993,
                  data: 'reports/companion/0x800/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1924,
                  timestamp: 1113938778868,
                  data: 'reports/companion/0x800/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2309,
                  timestamp: 1113939163743,
                  data: 'reports/companion/0x800/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2694,
                  timestamp: 1113939548618,
                  data: 'reports/companion/0x800/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3079,
                  timestamp: 1113939933493,
                  data: 'reports/companion/0x800/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1823.954952061844,
            numericUnit: 'millisecond',
            displayValue: '1.8 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '32a41d',
        url: 'https://games.cognotik.com/companion/3d-checkers/video.html',
        $url: 'https://games.cognotik.com/companion/3d-checkers/video.html',
        path: '/companion/3d-checkers/video.html',
        definition: {
          name: 'companion-3d-checkers-slug',
          path: '/companion/3d-checkers/video.html',
        },
      },
      reportId: '32a41d',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/3d-checkers/video',
      artifactUrl: '/reports/companion/3d-checkers/video',
      tasksTime: { inspectHtmlTask: 1797678951242, runLighthouseTask: 1797678953086 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: '3D Checkers — Video Demonstration · Cognotik Games',
          description:
            'Move diagonally and leap over rival pieces to capture them across a stack of 3D boards. Spin, slice, or X-ray the stack to spot multi-level jump chains against a computer opponent or a friend.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 23,
        htmlSize: 11174,
        description:
          'Move diagonally and leap over rival pieces to capture them across a stack of 3D boards. Spin, slice, or X-ray the stack to spot multi-level jump chains against a computer opponent or a friend.',
        title: '3D Checkers — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:15:55.157Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0.001 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,1,DIV,0,VIDEO,a,#document-fragment,0,DIV,2,DIV,0,DIV,1,DIV',
                    selector: 'div.sizing-small > div > div.transparent > div',
                    boundingRect: { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 },
                    snippet: '<div pseudo="-internal-media-controls-button-panel">',
                    nodeLabel: '0:01/ 0:59',
                  },
                  score: 0.0005792473368443928,
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1657.992,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0005792473368443928,
            numericUnit: 'unitless',
            displayValue: '0.001',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  newEngineResult: {
                    cumulativeLayoutShift: 0.0005792473368443928,
                    cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.93,
            scoreDisplayMode: 'numeric',
            numericValue: 1657.992,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1657.9920000000002,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3392,
              items: [
                {
                  timing: 424,
                  timestamp: 1113937334244,
                  data: 'reports/companion/3d-checkers/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 848,
                  timestamp: 1113937758244,
                  data: 'reports/companion/3d-checkers/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1272,
                  timestamp: 1113938182244,
                  data: 'reports/companion/3d-checkers/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1696,
                  timestamp: 1113938606244,
                  data: 'reports/companion/3d-checkers/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 2120,
                  timestamp: 1113939030244,
                  data: 'reports/companion/3d-checkers/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2544,
                  timestamp: 1113939454244,
                  data: 'reports/companion/3d-checkers/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2968,
                  timestamp: 1113939878244,
                  data: 'reports/companion/3d-checkers/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3392,
                  timestamp: 1113940302244,
                  data: 'reports/companion/3d-checkers/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1885.4787419488905,
            numericUnit: 'millisecond',
            displayValue: '1.9 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '929c9a',
        url: 'https://games.cognotik.com/companion/angry-cannons/video.html',
        $url: 'https://games.cognotik.com/companion/angry-cannons/video.html',
        path: '/companion/angry-cannons/video.html',
        definition: {
          name: 'companion-angry-cannons-slug',
          path: '/companion/angry-cannons/video.html',
        },
      },
      reportId: '929c9a',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/angry-cannons/video',
      artifactUrl: '/reports/companion/angry-cannons/video',
      tasksTime: { inspectHtmlTask: 1797678951329, runLighthouseTask: 1797678953129 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Angry Cannons — Video Demonstration · Cognotik Games',
          description:
            'Aim a cartoon cannon at destructible 3D block fortresses where nothing is invincible. Blast sand, wood, concrete, and steel with trick shells, topple towers onto bullseye targets, and build custom stages to share by link.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 23,
        htmlSize: 11398,
        description:
          'Aim a cartoon cannon at destructible 3D block fortresses where nothing is invincible. Blast sand, wood, concrete, and steel with trick shells, topple towers onto bullseye targets, and build custom stages to share by link.',
        title: 'Angry Cannons — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:15:55.223Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0.001 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,1,DIV,0,VIDEO,a,#document-fragment,0,DIV,2,DIV,0,DIV,1,DIV',
                    selector: 'div.sizing-small > div > div.transparent > div',
                    boundingRect: { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 },
                    snippet: '<div pseudo="-internal-media-controls-button-panel">',
                    nodeLabel: '0:01/ 1:13',
                  },
                  score: 0.0005792473368443928,
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1649.6349999999998,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0005792473368443928,
            numericUnit: 'unitless',
            displayValue: '0.001',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  newEngineResult: {
                    cumulativeLayoutShift: 0.0005792473368443928,
                    cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.93,
            scoreDisplayMode: 'numeric',
            numericValue: 1649.6349999999998,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1649.6349999999998,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3436,
              items: [
                {
                  timing: 430,
                  timestamp: 1113937397090,
                  data: 'reports/companion/angry-cannons/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 859,
                  timestamp: 1113937826590,
                  data: 'reports/companion/angry-cannons/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1289,
                  timestamp: 1113938256090,
                  data: 'reports/companion/angry-cannons/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1718,
                  timestamp: 1113938685590,
                  data: 'reports/companion/angry-cannons/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 2148,
                  timestamp: 1113939115090,
                  data: 'reports/companion/angry-cannons/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2577,
                  timestamp: 1113939544590,
                  data: 'reports/companion/angry-cannons/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 3007,
                  timestamp: 1113939974090,
                  data: 'reports/companion/angry-cannons/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3436,
                  timestamp: 1113940403590,
                  data: 'reports/companion/angry-cannons/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 2017.1345960812564,
            numericUnit: 'millisecond',
            displayValue: '2.0 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '2ea8c4',
        url: 'https://games.cognotik.com/companion/arcade-of-life/video.html',
        $url: 'https://games.cognotik.com/companion/arcade-of-life/video.html',
        path: '/companion/arcade-of-life/video.html',
        definition: {
          name: 'companion-arcade-of-life-slug',
          path: '/companion/arcade-of-life/video.html',
        },
      },
      reportId: '2ea8c4',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/arcade-of-life/video',
      artifactUrl: '/reports/companion/arcade-of-life/video',
      tasksTime: { inspectHtmlTask: 1797678951438, runLighthouseTask: 1797678953448 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'The Arcade of Life — Video Demonstration · Cognotik Games',
          description:
            'Draw living pixel patterns on a grid and watch them grow into shields and counterattacks against waves of incoming missiles. Play classic arcade modes, test 50+ rule variations, or experiment in the open sandbox.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 21,
        htmlSize: 11414,
        description:
          'Draw living pixel patterns on a grid and watch them grow into shields and counterattacks against waves of incoming missiles. Play classic arcade modes, test 50+ rule variations, or experiment in the open sandbox.',
        title: 'The Arcade of Life — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:15:55.574Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0.001 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,1,DIV,0,VIDEO,a,#document-fragment,0,DIV,2,DIV,0,DIV,1,DIV',
                    selector: 'div.sizing-small > div > div.transparent > div',
                    boundingRect: { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 },
                    snippet: '<div pseudo="-internal-media-controls-button-panel">',
                    nodeLabel: '0:01/ 1:03',
                  },
                  score: 0.0005792473368443928,
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1743.996,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0005792473368443928,
            numericUnit: 'unitless',
            displayValue: '0.001',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  newEngineResult: {
                    cumulativeLayoutShift: 0.0005792473368443928,
                    cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.91,
            scoreDisplayMode: 'numeric',
            numericValue: 1743.996,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1743.996,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3401,
              items: [
                {
                  timing: 425,
                  timestamp: 1113937795355,
                  data: 'reports/companion/arcade-of-life/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 850,
                  timestamp: 1113938220480,
                  data: 'reports/companion/arcade-of-life/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1275,
                  timestamp: 1113938645605,
                  data: 'reports/companion/arcade-of-life/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1701,
                  timestamp: 1113939070730,
                  data: 'reports/companion/arcade-of-life/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 2126,
                  timestamp: 1113939495855,
                  data: 'reports/companion/arcade-of-life/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2551,
                  timestamp: 1113939920980,
                  data: 'reports/companion/arcade-of-life/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2976,
                  timestamp: 1113940346105,
                  data: 'reports/companion/arcade-of-life/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3401,
                  timestamp: 1113940771230,
                  data: 'reports/companion/arcade-of-life/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 2215.1097939633364,
            numericUnit: 'millisecond',
            displayValue: '2.2 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '1ccc03',
        url: 'https://games.cognotik.com/companion/bridges/',
        $url: 'https://games.cognotik.com/companion/bridges/',
        path: '/companion/bridges/',
        definition: { name: 'companion-slug', path: '/companion/bridges/' },
      },
      reportId: '1ccc03',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/bridges',
      artifactUrl: '/reports/companion/bridges',
      tasksTime: { inspectHtmlTask: 1797678951534, runLighthouseTask: 1797678954084 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Bridges — Cognotik Games',
          description:
            'Claim tiles on a rotatable 3D board to connect your two opposite sides before your rivals do. Choose from dozens of tile patterns—where competing diagonal paths arch over each other as real 3D bridges.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 31,
        htmlSize: 23694,
        description:
          'Claim tiles on a rotatable 3D board to connect your two opposite sides before your rivals do. Choose from dozens of tile patterns—where competing diagonal paths arch over each other as real 3D bridges.',
        title: 'Bridges — Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:15:56.163Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0.001 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,2,DIV,0,VIDEO,a,#document-fragment,0,DIV,2,DIV,0,DIV,1,DIV',
                    selector: 'div.sizing-small > div > div > div',
                    boundingRect: {
                      top: 504,
                      bottom: 552,
                      left: 67,
                      right: 345,
                      width: 278,
                      height: 48,
                    },
                    snippet: '<div pseudo="-internal-media-controls-button-panel">',
                    nodeLabel: '0:00',
                  },
                  score: 0.0005792473368443928,
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1762.1915000000004,
            numericUnit: 'millisecond',
            displayValue: '1.8 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0005792473368443928,
            numericUnit: 'unitless',
            displayValue: '0.001',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  newEngineResult: {
                    cumulativeLayoutShift: 0.0005792473368443928,
                    cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.9,
            scoreDisplayMode: 'numeric',
            numericValue: 1762.1915000000004,
            numericUnit: 'millisecond',
            displayValue: '1.8 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1762.1915000000004,
            numericUnit: 'millisecond',
            displayValue: '1.8 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3344,
              items: [
                {
                  timing: 418,
                  timestamp: 1113938378905,
                  data: 'reports/companion/bridges/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 836,
                  timestamp: 1113938796905,
                  data: 'reports/companion/bridges/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1254,
                  timestamp: 1113939214905,
                  data: 'reports/companion/bridges/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1672,
                  timestamp: 1113939632905,
                  data: 'reports/companion/bridges/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 2090,
                  timestamp: 1113940050905,
                  data: 'reports/companion/bridges/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2508,
                  timestamp: 1113940468905,
                  data: 'reports/companion/bridges/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2926,
                  timestamp: 1113940886905,
                  data: 'reports/companion/bridges/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3344,
                  timestamp: 1113941304905,
                  data: 'reports/companion/bridges/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 2185.00258994112,
            numericUnit: 'millisecond',
            displayValue: '2.2 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '0fca13',
        url: 'https://games.cognotik.com/companion/bridges/video.html',
        $url: 'https://games.cognotik.com/companion/bridges/video.html',
        path: '/companion/bridges/video.html',
        definition: { name: 'companion-bridges-slug', path: '/companion/bridges/video.html' },
      },
      reportId: '0fca13',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/bridges/video',
      artifactUrl: '/reports/companion/bridges/video',
      tasksTime: { inspectHtmlTask: 1797678951623, runLighthouseTask: 1797678954589 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Bridges — Video Demonstration · Cognotik Games',
          description:
            'Claim tiles on a rotatable 3D board to connect your two opposite sides before your rivals do. Choose from dozens of tile patterns—where competing diagonal paths arch over each other as real 3D bridges.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 23,
        htmlSize: 11119,
        description:
          'Claim tiles on a rotatable 3D board to connect your two opposite sides before your rivals do. Choose from dozens of tile patterns—where competing diagonal paths arch over each other as real 3D bridges.',
        title: 'Bridges — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:15:56.679Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0.001 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,1,DIV,0,VIDEO,a,#document-fragment,0,DIV,2,DIV,0,DIV,1,DIV',
                    selector: 'div.sizing-small > div > div.transparent > div',
                    boundingRect: { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 },
                    snippet: '<div pseudo="-internal-media-controls-button-panel">',
                    nodeLabel: '0:01/ 4:19',
                  },
                  score: 0.0005792473368443928,
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1760.146,
            numericUnit: 'millisecond',
            displayValue: '1.8 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0005792473368443928,
            numericUnit: 'unitless',
            displayValue: '0.001',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  newEngineResult: {
                    cumulativeLayoutShift: 0.0005792473368443928,
                    cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.9,
            scoreDisplayMode: 'numeric',
            numericValue: 1760.146,
            numericUnit: 'millisecond',
            displayValue: '1.8 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1760.1460000000002,
            numericUnit: 'millisecond',
            displayValue: '1.8 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3283,
              items: [
                {
                  timing: 410,
                  timestamp: 1113938893149,
                  data: 'reports/companion/bridges/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 821,
                  timestamp: 1113939303524,
                  data: 'reports/companion/bridges/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1231,
                  timestamp: 1113939713899,
                  data: 'reports/companion/bridges/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1642,
                  timestamp: 1113940124274,
                  data: 'reports/companion/bridges/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 2052,
                  timestamp: 1113940534649,
                  data: 'reports/companion/bridges/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2462,
                  timestamp: 1113940945024,
                  data: 'reports/companion/bridges/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2873,
                  timestamp: 1113941355399,
                  data: 'reports/companion/bridges/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3283,
                  timestamp: 1113941765774,
                  data: 'reports/companion/bridges/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 2132.560384162808,
            numericUnit: 'millisecond',
            displayValue: '2.1 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: 'a0290d',
        url: 'https://games.cognotik.com/companion/chromatic-breakout/video.html',
        $url: 'https://games.cognotik.com/companion/chromatic-breakout/video.html',
        path: '/companion/chromatic-breakout/video.html',
        definition: {
          name: 'companion-chromatic-breakout-slug',
          path: '/companion/chromatic-breakout/video.html',
        },
      },
      reportId: 'a0290d',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/chromatic-breakout/video',
      artifactUrl: '/reports/companion/chromatic-breakout/video',
      tasksTime: { inspectHtmlTask: 1797678951750, runLighthouseTask: 1797678955057 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Chromatic Breakout — Video Demonstration · Cognotik Games',
          description:
            'Bounce a glowing ball off your paddle to smash walls of bricks while live colors and music shift with your combos, curving gravity fields, wrap-around portals, and marching brick waves.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 23,
        htmlSize: 11288,
        description:
          'Bounce a glowing ball off your paddle to smash walls of bricks while live colors and music shift with your combos, curving gravity fields, wrap-around portals, and marching brick waves.',
        title: 'Chromatic Breakout — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:15:57.499Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0.001 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,1,DIV,0,VIDEO,a,#document-fragment,0,DIV,2,DIV,0,DIV,1,DIV',
                    selector: 'div.sizing-small > div > div.transparent > div',
                    boundingRect: { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 },
                    snippet: '<div pseudo="-internal-media-controls-button-panel">',
                    nodeLabel: '0:01/ 1:04',
                  },
                  score: 0.0005792473368443928,
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1638.6040000000003,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0005792473368443928,
            numericUnit: 'unitless',
            displayValue: '0.001',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  newEngineResult: {
                    cumulativeLayoutShift: 0.0005792473368443928,
                    cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.93,
            scoreDisplayMode: 'numeric',
            numericValue: 1638.6040000000003,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1638.6040000000003,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3416,
              items: [
                {
                  timing: 427,
                  timestamp: 1113939741907,
                  data: 'reports/companion/chromatic-breakout/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 854,
                  timestamp: 1113940168907,
                  data: 'reports/companion/chromatic-breakout/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1281,
                  timestamp: 1113940595907,
                  data: 'reports/companion/chromatic-breakout/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1708,
                  timestamp: 1113941022907,
                  data: 'reports/companion/chromatic-breakout/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 2135,
                  timestamp: 1113941449907,
                  data: 'reports/companion/chromatic-breakout/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2562,
                  timestamp: 1113941876907,
                  data: 'reports/companion/chromatic-breakout/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2989,
                  timestamp: 1113942303907,
                  data: 'reports/companion/chromatic-breakout/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3416,
                  timestamp: 1113942730907,
                  data: 'reports/companion/chromatic-breakout/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1971.947531853294,
            numericUnit: 'millisecond',
            displayValue: '2.0 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '14a3f0',
        url: 'https://games.cognotik.com/companion/chromatic-dash/',
        $url: 'https://games.cognotik.com/companion/chromatic-dash/',
        path: '/companion/chromatic-dash/',
        definition: { name: 'companion-slug', path: '/companion/chromatic-dash/' },
      },
      reportId: '14a3f0',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/chromatic-dash',
      artifactUrl: '/reports/companion/chromatic-dash',
      tasksTime: { inspectHtmlTask: 1797678951830, runLighthouseTask: 1797678956280 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Chromatic Dash — Cognotik Games',
          description:
            'Tap or hold one button to leap spikes, fly through tight tunnels, and flip gravity across six rhythm-synced obstacle courses. Every portal shifts your movement, colors, and music on the fly.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 30,
        htmlSize: 23763,
        description:
          'Tap or hold one button to leap spikes, fly through tight tunnels, and flip gravity across six rhythm-synced obstacle courses. Every portal shifts your movement, colors, and music on the fly.',
        title: 'Chromatic Dash — Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:15:58.881Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: null,
            scoreDisplayMode: 'notApplicable',
            metricSavings: { CLS: 0 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1637.473,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'unitless',
            displayValue: '0',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0,
                  newEngineResult: { cumulativeLayoutShift: 0, cumulativeLayoutShiftMainFrame: 0 },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.93,
            scoreDisplayMode: 'numeric',
            numericValue: 1637.473,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1637.473,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3330,
              items: [
                {
                  timing: 416,
                  timestamp: 1113941205301,
                  data: 'reports/companion/chromatic-dash/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 833,
                  timestamp: 1113941621551,
                  data: 'reports/companion/chromatic-dash/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1249,
                  timestamp: 1113942037801,
                  data: 'reports/companion/chromatic-dash/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1665,
                  timestamp: 1113942454051,
                  data: 'reports/companion/chromatic-dash/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 2081,
                  timestamp: 1113942870301,
                  data: 'reports/companion/chromatic-dash/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2498,
                  timestamp: 1113943286551,
                  data: 'reports/companion/chromatic-dash/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2914,
                  timestamp: 1113943702801,
                  data: 'reports/companion/chromatic-dash/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3330,
                  timestamp: 1113944119051,
                  data: 'reports/companion/chromatic-dash/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 2142.396309916686,
            numericUnit: 'millisecond',
            displayValue: '2.1 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '9d5b8d',
        url: 'https://games.cognotik.com/companion/chromatic-fishes/',
        $url: 'https://games.cognotik.com/companion/chromatic-fishes/',
        path: '/companion/chromatic-fishes/',
        definition: { name: 'companion-slug', path: '/companion/chromatic-fishes/' },
      },
      reportId: '9d5b8d',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/chromatic-fishes',
      artifactUrl: '/reports/companion/chromatic-fishes',
      tasksTime: { inspectHtmlTask: 1797678951842, runLighthouseTask: 1797678955702 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Chromatic Fishes — Cognotik Games',
          description:
            'Breed and evolve shimmering 3D aquarium fish in real time — catch wild fish from five ponds, mix real inherited traits for iridescent scales, flowing fins, and living patterns, grow swaying plants, and share prized fish with a link.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 29,
        htmlSize: 22300,
        description:
          'Breed and evolve shimmering 3D aquarium fish in real time — catch wild fish from five ponds, mix real inherited traits for iridescent scales, flowing fins, and living patterns, grow swaying plants, and share prized fish with a link.',
        title: 'Chromatic Fishes — Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:15:58.311Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: null,
            scoreDisplayMode: 'notApplicable',
            metricSavings: { CLS: 0 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1633.057,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'unitless',
            displayValue: '0',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0,
                  newEngineResult: { cumulativeLayoutShift: 0, cumulativeLayoutShiftMainFrame: 0 },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.93,
            scoreDisplayMode: 'numeric',
            numericValue: 1633.057,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1633.0570000000002,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3392,
              items: [
                {
                  timing: 424,
                  timestamp: 1113940767965,
                  data: 'reports/companion/chromatic-fishes/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 848,
                  timestamp: 1113941191965,
                  data: 'reports/companion/chromatic-fishes/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1272,
                  timestamp: 1113941615965,
                  data: 'reports/companion/chromatic-fishes/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1696,
                  timestamp: 1113942039965,
                  data: 'reports/companion/chromatic-fishes/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 2120,
                  timestamp: 1113942463965,
                  data: 'reports/companion/chromatic-fishes/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2544,
                  timestamp: 1113942887965,
                  data: 'reports/companion/chromatic-fishes/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2968,
                  timestamp: 1113943311965,
                  data: 'reports/companion/chromatic-fishes/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3392,
                  timestamp: 1113943735965,
                  data: 'reports/companion/chromatic-fishes/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 2245.9522599714273,
            numericUnit: 'millisecond',
            displayValue: '2.2 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '074a46',
        url: 'https://games.cognotik.com/companion/iso-match/',
        $url: 'https://games.cognotik.com/companion/iso-match/',
        path: '/companion/iso-match/',
        definition: { name: 'companion-slug', path: '/companion/iso-match/' },
      },
      reportId: '074a46',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/iso-match',
      artifactUrl: '/reports/companion/iso-match',
      tasksTime: { inspectHtmlTask: 1797678951929, runLighthouseTask: 1797678956806 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'IsoMatch — Cognotik Games',
          description:
            'Spot matching twins in a grid of spinning 3D block sculptures, faceted crystals, and geometric shapes rotated in plain sight. Race the clock, chain combos, and clear the board.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 30,
        htmlSize: 22625,
        description:
          'Spot matching twins in a grid of spinning 3D block sculptures, faceted crystals, and geometric shapes rotated in plain sight. Race the clock, chain combos, and clear the board.',
        title: 'IsoMatch — Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:15:59.347Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-H1',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,2,DIV,2,SECTION,1,DIV,0,DIV,0,DIV,0,H1',
                    selector: 'div.pv-panels > div#pv-iso-match-panel-overview > div.pv-prose > h1',
                    boundingRect: {
                      top: 724,
                      bottom: 757,
                      left: 64,
                      right: 348,
                      width: 283,
                      height: 33,
                    },
                    snippet: '<h1>',
                    nodeLabel: 'IsoMatch',
                  },
                  score: 0.0001465493665889547,
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1626.538,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0001465493665889547,
            numericUnit: 'unitless',
            displayValue: '0',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0001465493665889547,
                  newEngineResult: {
                    cumulativeLayoutShift: 0.0001465493665889547,
                    cumulativeLayoutShiftMainFrame: 0.0001465493665889547,
                  },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.93,
            scoreDisplayMode: 'numeric',
            numericValue: 1626.538,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1626.538,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3614,
              items: [
                {
                  timing: 452,
                  timestamp: 1113942187449,
                  data: 'reports/companion/iso-match/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 904,
                  timestamp: 1113942639199,
                  data: 'reports/companion/iso-match/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1355,
                  timestamp: 1113943090949,
                  data: 'reports/companion/iso-match/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1807,
                  timestamp: 1113943542699,
                  data: 'reports/companion/iso-match/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 2259,
                  timestamp: 1113943994449,
                  data: 'reports/companion/iso-match/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2711,
                  timestamp: 1113944446199,
                  data: 'reports/companion/iso-match/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 3162,
                  timestamp: 1113944897949,
                  data: 'reports/companion/iso-match/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3614,
                  timestamp: 1113945349699,
                  data: 'reports/companion/iso-match/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 0.98,
            scoreDisplayMode: 'numeric',
            numericValue: 2353.3533281862256,
            numericUnit: 'millisecond',
            displayValue: '2.4 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: 'c75c5c',
        url: 'https://games.cognotik.com/companion/marching-orders/video.html',
        $url: 'https://games.cognotik.com/companion/marching-orders/video.html',
        path: '/companion/marching-orders/video.html',
        definition: {
          name: 'companion-marching-orders-slug',
          path: '/companion/marching-orders/video.html',
        },
      },
      reportId: 'c75c5c',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/marching-orders/video',
      artifactUrl: '/reports/companion/marching-orders/video',
      tasksTime: { inspectHtmlTask: 1797678952009, runLighthouseTask: 1797678965769 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Marching Orders — Video Demonstration · Cognotik Games',
          description:
            'Steer a relentless column of marching troops through 3D block fortresses without controlling any soldier directly. Plant directional signs, drop gear crates, and carve paths past guards to reach the vault.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 23,
        htmlSize: 11327,
        description:
          'Steer a relentless column of marching troops through 3D block fortresses without controlling any soldier directly. Plant directional signs, drop gear crates, and carve paths past guards to reach the vault.',
        title: 'Marching Orders — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:08.007Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0.001 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,1,DIV,0,VIDEO,a,#document-fragment,0,DIV,2,DIV,0,DIV,1,DIV',
                    selector: 'div.sizing-small > div > div.transparent > div',
                    boundingRect: { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 },
                    snippet: '<div pseudo="-internal-media-controls-button-panel">',
                    nodeLabel: '0:01/ 1:04',
                  },
                  score: 0.0005792473368443928,
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1569.3526000000002,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0005792473368443928,
            numericUnit: 'unitless',
            displayValue: '0.001',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.95,
            scoreDisplayMode: 'numeric',
            numericValue: 1569.3526000000002,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1569.3526000000002,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3000,
              items: [
                {
                  timing: 375,
                  timestamp: 1113950118445,
                  data: 'reports/companion/marching-orders/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 750,
                  timestamp: 1113950493445,
                  data: 'reports/companion/marching-orders/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1125,
                  timestamp: 1113950868445,
                  data: 'reports/companion/marching-orders/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1500,
                  timestamp: 1113951243445,
                  data: 'reports/companion/marching-orders/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1875,
                  timestamp: 1113951618445,
                  data: 'reports/companion/marching-orders/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2250,
                  timestamp: 1113951993445,
                  data: 'reports/companion/marching-orders/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2625,
                  timestamp: 1113952368445,
                  data: 'reports/companion/marching-orders/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3000,
                  timestamp: 1113952743445,
                  data: 'reports/companion/marching-orders/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1569.3526000000002,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: 'f5583b',
        url: 'https://games.cognotik.com/companion/mineminer/video.html',
        $url: 'https://games.cognotik.com/companion/mineminer/video.html',
        path: '/companion/mineminer/video.html',
        definition: { name: 'companion-mineminer-slug', path: '/companion/mineminer/video.html' },
      },
      reportId: 'f5583b',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/mineminer/video',
      artifactUrl: '/reports/companion/mineminer/video',
      tasksTime: { inspectHtmlTask: 1797678952021, runLighthouseTask: 1797678957321 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'MineMiner — Video Demonstration · Cognotik Games',
          description:
            'Chip away at a 3D stone vault block by block, reading glowing number clues floating in mid-air to mark and defuse hidden mines — from above or right inside the tunnels you carve.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 23,
        htmlSize: 11069,
        description:
          'Chip away at a 3D stone vault block by block, reading glowing number clues floating in mid-air to mark and defuse hidden mines — from above or right inside the tunnels you carve.',
        title: 'MineMiner — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:15:59.882Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0.001 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,1,DIV,0,VIDEO,a,#document-fragment,0,DIV,2,DIV,0,DIV,1,DIV',
                    selector: 'div.sizing-small > div > div.transparent > div',
                    boundingRect: { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 },
                    snippet: '<div pseudo="-internal-media-controls-button-panel">',
                    nodeLabel: '0:01/ 1:04',
                  },
                  score: 0.0005792473368443928,
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1661.6689999999999,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0005792473368443928,
            numericUnit: 'unitless',
            displayValue: '0.001',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  newEngineResult: {
                    cumulativeLayoutShift: 0.0005792473368443928,
                    cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.93,
            scoreDisplayMode: 'numeric',
            numericValue: 1661.6689999999999,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1661.6689999999999,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3579,
              items: [
                {
                  timing: 447,
                  timestamp: 1113942322045,
                  data: 'reports/companion/mineminer/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 895,
                  timestamp: 1113942769420,
                  data: 'reports/companion/mineminer/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1342,
                  timestamp: 1113943216795,
                  data: 'reports/companion/mineminer/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1790,
                  timestamp: 1113943664170,
                  data: 'reports/companion/mineminer/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 2237,
                  timestamp: 1113944111545,
                  data: 'reports/companion/mineminer/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2684,
                  timestamp: 1113944558920,
                  data: 'reports/companion/mineminer/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 3132,
                  timestamp: 1113945006295,
                  data: 'reports/companion/mineminer/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3579,
                  timestamp: 1113945453670,
                  data: 'reports/companion/mineminer/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 0.98,
            scoreDisplayMode: 'numeric',
            numericValue: 2354.554106005287,
            numericUnit: 'millisecond',
            displayValue: '2.4 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '960dac',
        url: 'https://games.cognotik.com/companion/number-crush/',
        $url: 'https://games.cognotik.com/companion/number-crush/',
        path: '/companion/number-crush/',
        definition: { name: 'companion-slug', path: '/companion/number-crush/' },
      },
      reportId: '960dac',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/number-crush',
      artifactUrl: '/reports/companion/number-crush',
      tasksTime: { inspectHtmlTask: 1797678952070, runLighthouseTask: 1797678957920 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Number Crush — Cognotik Games',
          description:
            'Drag across connected number tiles on a honeycomb board to make chains that add up, multiply, or follow a pattern. Clear tiles, watch fresh numbers drop in, and build fast-paced combos across ten playful rules.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 31,
        htmlSize: 24670,
        description:
          'Drag across connected number tiles on a honeycomb board to make chains that add up, multiply, or follow a pattern. Clear tiles, watch fresh numbers drop in, and build fast-paced combos across ten playful rules.',
        title: 'Number Crush — Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:00.596Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0.001 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,2,DIV,0,VIDEO,a,#document-fragment,0,DIV,2,DIV,0,DIV,1,DIV',
                    selector: 'div.sizing-small > div > div > div',
                    boundingRect: {
                      top: 530,
                      bottom: 578,
                      left: 67,
                      right: 345,
                      width: 278,
                      height: 48,
                    },
                    snippet: '<div pseudo="-internal-media-controls-button-panel">',
                    nodeLabel: '0:00',
                  },
                  score: 0.0005792473368443928,
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1697.1860000000001,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0005792473368443928,
            numericUnit: 'unitless',
            displayValue: '0.001',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  newEngineResult: {
                    cumulativeLayoutShift: 0.0005792473368443928,
                    cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.92,
            scoreDisplayMode: 'numeric',
            numericValue: 1697.1860000000001,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1697.1860000000001,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3612,
              items: [
                {
                  timing: 452,
                  timestamp: 1113942870379,
                  data: 'reports/companion/number-crush/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 903,
                  timestamp: 1113943321879,
                  data: 'reports/companion/number-crush/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1355,
                  timestamp: 1113943773379,
                  data: 'reports/companion/number-crush/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1806,
                  timestamp: 1113944224879,
                  data: 'reports/companion/number-crush/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 2258,
                  timestamp: 1113944676379,
                  data: 'reports/companion/number-crush/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2709,
                  timestamp: 1113945127879,
                  data: 'reports/companion/number-crush/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 3161,
                  timestamp: 1113945579379,
                  data: 'reports/companion/number-crush/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3612,
                  timestamp: 1113946030879,
                  data: 'reports/companion/number-crush/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 0.98,
            scoreDisplayMode: 'numeric',
            numericValue: 2440.9591299890512,
            numericUnit: 'millisecond',
            displayValue: '2.4 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '067cd7',
        url: 'https://games.cognotik.com/companion/number-crush/video.html',
        $url: 'https://games.cognotik.com/companion/number-crush/video.html',
        path: '/companion/number-crush/video.html',
        definition: {
          name: 'companion-number-crush-slug',
          path: '/companion/number-crush/video.html',
        },
      },
      reportId: '067cd7',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/number-crush/video',
      artifactUrl: '/reports/companion/number-crush/video',
      tasksTime: { inspectHtmlTask: 1797678952157, runLighthouseTask: 1797678966691 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Number Crush — Video Demonstration · Cognotik Games',
          description:
            'Drag across connected number tiles on a honeycomb board to make chains that add up, multiply, or follow a pattern. Clear tiles, watch fresh numbers drop in, and build fast-paced combos across ten playful rules.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 23,
        htmlSize: 11292,
        description:
          'Drag across connected number tiles on a honeycomb board to make chains that add up, multiply, or follow a pattern. Clear tiles, watch fresh numbers drop in, and build fast-paced combos across ten playful rules.',
        title: 'Number Crush — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:08.976Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0.001 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,1,DIV,0,VIDEO,a,#document-fragment,0,DIV,2,DIV,0,DIV,1,DIV',
                    selector: 'div.sizing-small > div > div.transparent > div',
                    boundingRect: { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 },
                    snippet: '<div pseudo="-internal-media-controls-button-panel">',
                    nodeLabel: '0:01/ 0:58',
                  },
                  score: 0.0005792473368443928,
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1574.6114000000002,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0005792473368443928,
            numericUnit: 'unitless',
            displayValue: '0.001',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0005792473368443928,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.94,
            scoreDisplayMode: 'numeric',
            numericValue: 1574.6114000000002,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1574.6114000000002,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3022,
              items: [
                {
                  timing: 378,
                  timestamp: 1113951083810,
                  data: 'reports/companion/number-crush/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 756,
                  timestamp: 1113951461560,
                  data: 'reports/companion/number-crush/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1133,
                  timestamp: 1113951839310,
                  data: 'reports/companion/number-crush/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1511,
                  timestamp: 1113952217060,
                  data: 'reports/companion/number-crush/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1889,
                  timestamp: 1113952594810,
                  data: 'reports/companion/number-crush/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2267,
                  timestamp: 1113952972560,
                  data: 'reports/companion/number-crush/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2644,
                  timestamp: 1113953350310,
                  data: 'reports/companion/number-crush/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3022,
                  timestamp: 1113953728060,
                  data: 'reports/companion/number-crush/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1574.6114000000002,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '0b6229',
        url: 'https://games.cognotik.com/companion/squirrely/',
        $url: 'https://games.cognotik.com/companion/squirrely/',
        path: '/companion/squirrely/',
        definition: { name: 'companion-slug', path: '/companion/squirrely/' },
      },
      reportId: '0b6229',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/squirrely',
      artifactUrl: '/reports/companion/squirrely',
      tasksTime: { inspectHtmlTask: 1797678952208, runLighthouseTask: 1797678966813 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Squirrely — Cognotik Games',
          description:
            'Hop across a busy 3D highway to fill every tree hollow, grabbing acorns and outsmarting drivers whose personalities range from cautious to road-raging.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 31,
        htmlSize: 23959,
        description:
          'Hop across a busy 3D highway to fill every tree hollow, grabbing acorns and outsmarting drivers whose personalities range from cautious to road-raging.',
        title: 'Squirrely — Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:09.036Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0.001 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,2,DIV,0,VIDEO,a,#document-fragment,0,DIV,2,DIV,0,DIV,1,DIV',
                    selector: 'div.sizing-small > div > div > div',
                    boundingRect: {
                      top: 530,
                      bottom: 578,
                      left: 67,
                      right: 345,
                      width: 278,
                      height: 48,
                    },
                    snippet: '<div pseudo="-internal-media-controls-button-panel">',
                    nodeLabel: '0:00',
                  },
                  score: 0.0006554111884392503,
                  subItems: {
                    type: 'subitems',
                    items: [
                      {
                        extra: {
                          type: 'url',
                          value:
                            'https://fonts.gstatic.com/s/inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2',
                        },
                        cause: 'Web font loaded',
                      },
                    ],
                  },
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1555.4503999999997,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0006554111884392503,
            numericUnit: 'unitless',
            displayValue: '0.001',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0006554111884392503,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.95,
            scoreDisplayMode: 'numeric',
            numericValue: 1555.4503999999997,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1555.4503999999997,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3000,
              items: [
                {
                  timing: 375,
                  timestamp: 1113951160121,
                  data: 'reports/companion/squirrely/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 750,
                  timestamp: 1113951535121,
                  data: 'reports/companion/squirrely/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1125,
                  timestamp: 1113951910121,
                  data: 'reports/companion/squirrely/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1500,
                  timestamp: 1113952285121,
                  data: 'reports/companion/squirrely/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1875,
                  timestamp: 1113952660121,
                  data: 'reports/companion/squirrely/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2250,
                  timestamp: 1113953035121,
                  data: 'reports/companion/squirrely/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2625,
                  timestamp: 1113953410121,
                  data: 'reports/companion/squirrely/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3000,
                  timestamp: 1113953785121,
                  data: 'reports/companion/squirrely/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1555.4503999999997,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: 'e3472c',
        url: 'https://games.cognotik.com/companion/squirrely/video.html',
        $url: 'https://games.cognotik.com/companion/squirrely/video.html',
        path: '/companion/squirrely/video.html',
        definition: { name: 'companion-squirrely-slug', path: '/companion/squirrely/video.html' },
      },
      reportId: 'e3472c',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/squirrely/video',
      artifactUrl: '/reports/companion/squirrely/video',
      tasksTime: { inspectHtmlTask: 1797678952206, runLighthouseTask: 1797678966183 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Squirrely — Video Demonstration · Cognotik Games',
          description:
            'Hop across a busy 3D highway to fill every tree hollow, grabbing acorns and outsmarting drivers whose personalities range from cautious to road-raging.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 23,
        htmlSize: 10924,
        description:
          'Hop across a busy 3D highway to fill every tree hollow, grabbing acorns and outsmarting drivers whose personalities range from cautious to road-raging.',
        title: 'Squirrely — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:08.423Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '2 layout shifts found',
            metricSavings: { CLS: 0.001 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-2-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,1,DIV,0,VIDEO,a,#document-fragment,0,DIV,2,DIV,0,DIV,1,DIV',
                    selector: 'div.sizing-small > div > div.transparent > div',
                    boundingRect: { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 },
                    snippet: '<div pseudo="-internal-media-controls-button-panel">',
                    nodeLabel: '0:01/ 2:12',
                  },
                  score: 0.0005792473368443928,
                },
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-SPAN',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,2,DIV,1,DIV,1,A,1,SPAN',
                    selector: 'div.modal-body > div.modal-actions > a.pv-action-link > span',
                    boundingRect: {
                      top: 750,
                      bottom: 774,
                      left: 182,
                      right: 196,
                      width: 14,
                      height: 24,
                    },
                    snippet: '<span aria-hidden="true">',
                    nodeLabel: '→',
                  },
                  score: 0.000006555052543839137,
                  subItems: {
                    type: 'subitems',
                    items: [
                      {
                        extra: {
                          type: 'url',
                          value:
                            'https://fonts.gstatic.com/s/fraunces/v40/6NU78FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0KxC9TeP2Xz5c.woff2',
                        },
                        cause: 'Web font loaded',
                      },
                      {
                        extra: {
                          type: 'url',
                          value:
                            'https://fonts.gstatic.com/s/inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2',
                        },
                        cause: 'Web font loaded',
                      },
                    ],
                  },
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1564.3304000000003,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.000585802389388232,
            numericUnit: 'unitless',
            displayValue: '0.001',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.000585802389388232,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.95,
            scoreDisplayMode: 'numeric',
            numericValue: 1564.3304000000003,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1564.3304000000003,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3000,
              items: [
                {
                  timing: 375,
                  timestamp: 1113950570240,
                  data: 'reports/companion/squirrely/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 750,
                  timestamp: 1113950945240,
                  data: 'reports/companion/squirrely/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1125,
                  timestamp: 1113951320240,
                  data: 'reports/companion/squirrely/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1500,
                  timestamp: 1113951695240,
                  data: 'reports/companion/squirrely/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1875,
                  timestamp: 1113952070240,
                  data: 'reports/companion/squirrely/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2250,
                  timestamp: 1113952445240,
                  data: 'reports/companion/squirrely/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2625,
                  timestamp: 1113952820240,
                  data: 'reports/companion/squirrely/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3000,
                  timestamp: 1113953195240,
                  data: 'reports/companion/squirrely/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1564.3304000000003,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '0fcf71',
        url: 'https://games.cognotik.com/companion/stereo-arcade/video.html',
        $url: 'https://games.cognotik.com/companion/stereo-arcade/video.html',
        path: '/companion/stereo-arcade/video.html',
        definition: {
          name: 'companion-stereo-arcade-slug',
          path: '/companion/stereo-arcade/video.html',
        },
      },
      reportId: '0fcf71',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/stereo-arcade/video',
      artifactUrl: '/reports/companion/stereo-arcade/video',
      tasksTime: { inspectHtmlTask: 1797678952342, runLighthouseTask: 1797678967434 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Stereo Arcade — Video Demonstration · Cognotik Games',
          description:
            'Relax your eyes to see hidden 3D boards pop out of Magic Eye–style static, then play eight live classics—bounce paddles in Pong, navigate mazes, match shapes, hunt hidden words, and play Tic-Tac-Toe.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 23,
        htmlSize: 11264,
        description:
          'Relax your eyes to see hidden 3D boards pop out of Magic Eye–style static, then play eight live classics—bounce paddles in Pong, navigate mazes, match shapes, hunt hidden words, and play Tic-Tac-Toe.',
        title: 'Stereo Arcade — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:09.567Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '2 layout shifts found',
            metricSavings: { CLS: 0.004 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,2,DIV,1,DIV',
                    selector:
                      'main.pv-page-shell > div.pv-page-card > div.modal-body > div.modal-actions',
                    boundingRect: {
                      top: 769,
                      bottom: 937,
                      left: 49,
                      right: 363,
                      width: 314,
                      height: 168,
                    },
                    snippet: '<div class="modal-actions">',
                    nodeLabel: '▶\nPLAY NOW\nFull project page\n→\nDemo Series\n→',
                  },
                  score: 0.003498544511367158,
                },
                {
                  node: {
                    type: 'node',
                    lhId: 'page-2-A',
                    path: '1,HTML,1,BODY,2,NAV,3,A',
                    selector: 'body > nav > a.nav-link',
                    boundingRect: {
                      top: 4,
                      bottom: 51,
                      left: 324,
                      right: 366,
                      width: 42,
                      height: 46,
                    },
                    snippet: '<a class="nav-link" href="../index.html">',
                    nodeLabel: 'All pages',
                  },
                  score: 0.0006817281521576893,
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1555.7435999999998,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0041802726635248475,
            numericUnit: 'unitless',
            displayValue: '0.004',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0041802726635248475,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.95,
            scoreDisplayMode: 'numeric',
            numericValue: 1555.7435999999998,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1555.7435999999998,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3000,
              items: [
                {
                  timing: 375,
                  timestamp: 1113951749645,
                  data: 'reports/companion/stereo-arcade/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 750,
                  timestamp: 1113952124645,
                  data: 'reports/companion/stereo-arcade/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1125,
                  timestamp: 1113952499645,
                  data: 'reports/companion/stereo-arcade/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1500,
                  timestamp: 1113952874645,
                  data: 'reports/companion/stereo-arcade/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1875,
                  timestamp: 1113953249645,
                  data: 'reports/companion/stereo-arcade/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2250,
                  timestamp: 1113953624645,
                  data: 'reports/companion/stereo-arcade/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2625,
                  timestamp: 1113953999645,
                  data: 'reports/companion/stereo-arcade/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3000,
                  timestamp: 1113954374645,
                  data: 'reports/companion/stereo-arcade/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1555.7435999999998,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '36f144',
        url: 'https://games.cognotik.com/companion/tic-tac-mole/video.html',
        $url: 'https://games.cognotik.com/companion/tic-tac-mole/video.html',
        path: '/companion/tic-tac-mole/video.html',
        definition: {
          name: 'companion-tic-tac-mole-slug',
          path: '/companion/tic-tac-mole/video.html',
        },
      },
      reportId: '36f144',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/tic-tac-mole/video',
      artifactUrl: '/reports/companion/tic-tac-mole/video',
      tasksTime: { inspectHtmlTask: 1797678952347, runLighthouseTask: 1797678967232 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Tic-Tac-Mole — Video Demonstration · Cognotik Games',
          description:
            'Defend 4, 9, or 16 Tic-Tac-Toe boards at once as an unbeatable computer opponent pops up on a random board each turn. Block three-in-a-row before the countdown runs out, or the game plays a random square for you.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 23,
        htmlSize: 11301,
        description:
          'Defend 4, 9, or 16 Tic-Tac-Toe boards at once as an unbeatable computer opponent pops up on a random board each turn. Block three-in-a-row before the countdown runs out, or the game plays a random square for you.',
        title: 'Tic-Tac-Mole — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:09.413Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0.026000000000000002 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,2,DIV',
                    selector: 'body > main.pv-page-shell > div.pv-page-card > div.modal-body',
                    boundingRect: {
                      top: 526,
                      bottom: 951,
                      left: 21,
                      right: 391,
                      width: 370,
                      height: 424,
                    },
                    snippet: '<div class="modal-body">',
                    nodeLabel:
                      'Defend 4, 9, or 16 Tic-Tac-Toe boards at once as an unbeatable computer opponen…',
                  },
                  score: 0.02643627897834909,
                  subItems: {
                    type: 'subitems',
                    items: [
                      {
                        extra: {
                          type: 'url',
                          value:
                            'https://fonts.gstatic.com/s/fraunces/v40/6NU78FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0KxC9TeP2Xz5c.woff2',
                        },
                        cause: 'Web font loaded',
                      },
                      {
                        extra: {
                          type: 'url',
                          value:
                            'https://fonts.gstatic.com/s/inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2',
                        },
                        cause: 'Web font loaded',
                      },
                      {
                        extra: {
                          type: 'url',
                          value:
                            'https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPxDcwgknk-4.woff2',
                        },
                        cause: 'Web font loaded',
                      },
                    ],
                  },
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1569.6544,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.02643627897834909,
            numericUnit: 'unitless',
            displayValue: '0.026',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.02643627897834909,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.95,
            scoreDisplayMode: 'numeric',
            numericValue: 1569.6544,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1569.6544,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3365,
              items: [
                {
                  timing: 421,
                  timestamp: 1113951589439,
                  data: 'reports/companion/tic-tac-mole/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 841,
                  timestamp: 1113952010064,
                  data: 'reports/companion/tic-tac-mole/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1262,
                  timestamp: 1113952430689,
                  data: 'reports/companion/tic-tac-mole/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1683,
                  timestamp: 1113952851314,
                  data: 'reports/companion/tic-tac-mole/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 2103,
                  timestamp: 1113953271939,
                  data: 'reports/companion/tic-tac-mole/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2524,
                  timestamp: 1113953692564,
                  data: 'reports/companion/tic-tac-mole/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2944,
                  timestamp: 1113954113189,
                  data: 'reports/companion/tic-tac-mole/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3365,
                  timestamp: 1113954533814,
                  data: 'reports/companion/tic-tac-mole/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1569.6544,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: 'b32e9d',
        url: 'https://games.cognotik.com/companion/tomb-crawler/',
        $url: 'https://games.cognotik.com/companion/tomb-crawler/',
        path: '/companion/tomb-crawler/',
        definition: { name: 'companion-slug', path: '/companion/tomb-crawler/' },
      },
      reportId: 'b32e9d',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/tomb-crawler',
      artifactUrl: '/reports/companion/tomb-crawler',
      tasksTime: { inspectHtmlTask: 1797678952354, runLighthouseTask: 1797678967842 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Tomb Crawler — Cognotik Games',
          description:
            'Guide a lone explorer through an endless torch-lit honeycomb tomb—sweep up gold, dodge roaming guardians, and blast shortcuts through cracked sandstone walls with bombs and fire.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 31,
        htmlSize: 23571,
        description:
          'Guide a lone explorer through an endless torch-lit honeycomb tomb—sweep up gold, dodge roaming guardians, and blast shortcuts through cracked sandstone walls with bombs and fire.',
        title: 'Tomb Crawler — Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:09.980Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: null,
            scoreDisplayMode: 'notApplicable',
            metricSavings: { CLS: 0 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1553.3285999999998,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'unitless',
            displayValue: '0',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0,
                  newEngineResult: { cumulativeLayoutShift: 0, cumulativeLayoutShiftMainFrame: 0 },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.95,
            scoreDisplayMode: 'numeric',
            numericValue: 1553.3285999999998,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1553.3285999999998,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3000,
              items: [
                {
                  timing: 375,
                  timestamp: 1113952161580,
                  data: 'reports/companion/tomb-crawler/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 750,
                  timestamp: 1113952536580,
                  data: 'reports/companion/tomb-crawler/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1125,
                  timestamp: 1113952911580,
                  data: 'reports/companion/tomb-crawler/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1500,
                  timestamp: 1113953286580,
                  data: 'reports/companion/tomb-crawler/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1875,
                  timestamp: 1113953661580,
                  data: 'reports/companion/tomb-crawler/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2250,
                  timestamp: 1113954036580,
                  data: 'reports/companion/tomb-crawler/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2625,
                  timestamp: 1113954411580,
                  data: 'reports/companion/tomb-crawler/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3000,
                  timestamp: 1113954786580,
                  data: 'reports/companion/tomb-crawler/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1632.3506662058253,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: 'a14eeb',
        url: 'https://games.cognotik.com/companion/tomb-crawler/video.html',
        $url: 'https://games.cognotik.com/companion/tomb-crawler/video.html',
        path: '/companion/tomb-crawler/video.html',
        definition: {
          name: 'companion-tomb-crawler-slug',
          path: '/companion/tomb-crawler/video.html',
        },
      },
      reportId: 'a14eeb',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/tomb-crawler/video',
      artifactUrl: '/reports/companion/tomb-crawler/video',
      tasksTime: { inspectHtmlTask: 1797678952384, runLighthouseTask: 1797678968787 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Tomb Crawler — Video Demonstration · Cognotik Games',
          description:
            'Guide a lone explorer through an endless torch-lit honeycomb tomb—sweep up gold, dodge roaming guardians, and blast shortcuts through cracked sandstone walls with bombs and fire.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 23,
        htmlSize: 11111,
        description:
          'Guide a lone explorer through an endless torch-lit honeycomb tomb—sweep up gold, dodge roaming guardians, and blast shortcuts through cracked sandstone walls with bombs and fire.',
        title: 'Tomb Crawler — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:11.166Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0.001 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,1,DIV,0,VIDEO,a,#document-fragment,0,DIV,2,DIV,0,DIV,1,DIV',
                    selector: 'div.sizing-small > div > div.transparent > div',
                    boundingRect: { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 },
                    snippet: '<div pseudo="-internal-media-controls-button-panel">',
                    nodeLabel: '0:01/ 1:26',
                  },
                  score: 0.0005821257547510971,
                  subItems: {
                    type: 'subitems',
                    items: [
                      {
                        extra: {
                          type: 'url',
                          value:
                            'https://fonts.gstatic.com/s/fraunces/v40/6NU78FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0KxC9TeP2Xz5c.woff2',
                        },
                        cause: 'Web font loaded',
                      },
                      {
                        extra: {
                          type: 'url',
                          value:
                            'https://fonts.gstatic.com/s/inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2',
                        },
                        cause: 'Web font loaded',
                      },
                      {
                        extra: {
                          type: 'url',
                          value:
                            'https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPxDcwgknk-4.woff2',
                        },
                        cause: 'Web font loaded',
                      },
                    ],
                  },
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1558.2186,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0005821257547510971,
            numericUnit: 'unitless',
            displayValue: '0.001',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0005821257547510971,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.95,
            scoreDisplayMode: 'numeric',
            numericValue: 1558.2186,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1558.2186000000002,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3001,
              items: [
                {
                  timing: 375,
                  timestamp: 1113953344323,
                  data: 'reports/companion/tomb-crawler/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 750,
                  timestamp: 1113953719448,
                  data: 'reports/companion/tomb-crawler/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1125,
                  timestamp: 1113954094573,
                  data: 'reports/companion/tomb-crawler/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1501,
                  timestamp: 1113954469698,
                  data: 'reports/companion/tomb-crawler/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1876,
                  timestamp: 1113954844823,
                  data: 'reports/companion/tomb-crawler/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2251,
                  timestamp: 1113955219948,
                  data: 'reports/companion/tomb-crawler/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2626,
                  timestamp: 1113955595073,
                  data: 'reports/companion/tomb-crawler/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3001,
                  timestamp: 1113955970198,
                  data: 'reports/companion/tomb-crawler/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1558.2186,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '2d40e6',
        url: 'https://games.cognotik.com/companion/troggle/video.html',
        $url: 'https://games.cognotik.com/companion/troggle/video.html',
        path: '/companion/troggle/video.html',
        definition: { name: 'companion-troggle-slug', path: '/companion/troggle/video.html' },
      },
      reportId: '2d40e6',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/troggle/video',
      artifactUrl: '/reports/companion/troggle/video',
      tasksTime: { inspectHtmlTask: 1797678952473, runLighthouseTask: 1797678969165 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Troggle — Video Demonstration · Cognotik Games',
          description:
            'Spin and peel apart a floating 3D cube of letters, tracing connected paths to spell hidden words. Score bigger for longer words and paths that dive deep through the cube!',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 23,
        htmlSize: 11004,
        description:
          'Spin and peel apart a floating 3D cube of letters, tracing connected paths to spell hidden words. Score bigger for longer words and paths that dive deep through the cube!',
        title: 'Troggle — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:11.609Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: null,
            scoreDisplayMode: 'notApplicable',
            metricSavings: { CLS: 0 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1568.7005999999997,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'unitless',
            displayValue: '0',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0,
                  newEngineResult: { cumulativeLayoutShift: 0, cumulativeLayoutShiftMainFrame: 0 },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.95,
            scoreDisplayMode: 'numeric',
            numericValue: 1568.7005999999997,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1568.7005999999997,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3219,
              items: [
                {
                  timing: 402,
                  timestamp: 1113953825020,
                  data: 'reports/companion/troggle/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 805,
                  timestamp: 1113954227395,
                  data: 'reports/companion/troggle/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1207,
                  timestamp: 1113954629770,
                  data: 'reports/companion/troggle/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1610,
                  timestamp: 1113955032145,
                  data: 'reports/companion/troggle/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 2012,
                  timestamp: 1113955434520,
                  data: 'reports/companion/troggle/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2414,
                  timestamp: 1113955836895,
                  data: 'reports/companion/troggle/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2817,
                  timestamp: 1113956239270,
                  data: 'reports/companion/troggle/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3219,
                  timestamp: 1113956641645,
                  data: 'reports/companion/troggle/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1897.527158017864,
            numericUnit: 'millisecond',
            displayValue: '1.9 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: 'e6beab',
        url: 'https://games.cognotik.com/companion/vocal-parkour/',
        $url: 'https://games.cognotik.com/companion/vocal-parkour/',
        path: '/companion/vocal-parkour/',
        definition: { name: 'companion-slug', path: '/companion/vocal-parkour/' },
      },
      reportId: 'e6beab',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/vocal-parkour',
      artifactUrl: '/reports/companion/vocal-parkour',
      tasksTime: { inspectHtmlTask: 1797678952516, runLighthouseTask: 1797678969769 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Vocal Parkour — Cognotik Games',
          description:
            'A voice-powered rhythm game where you hiss, pop, hum, and trill along a scrolling track to hit incoming targets. It learns your own voice right in your browser, with no audio ever leaving your device.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 28,
        htmlSize: 26047,
        description:
          'A voice-powered rhythm game where you hiss, pop, hum, and trill along a scrolling track to hit incoming targets. It learns your own voice right in your browser, with no audio ever leaving your device.',
        title: 'Vocal Parkour — Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:12.366Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0.005 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,3,DIV,1,DIV',
                    selector:
                      'main.pv-page-shell > div.pv-page-card > div.modal-body > div.modal-actions',
                    boundingRect: {
                      top: 789,
                      bottom: 899,
                      left: 49,
                      right: 363,
                      width: 314,
                      height: 110,
                    },
                    snippet: '<div class="modal-actions">',
                    nodeLabel: '▶\nPLAY NOW\n⇪\nShare\nWatch video page\n→',
                  },
                  score: 0.005050243344477861,
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1637.7884,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.005050243344477861,
            numericUnit: 'unitless',
            displayValue: '0.005',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.005050243344477861,
                  newEngineResult: {
                    cumulativeLayoutShift: 0.005050243344477861,
                    cumulativeLayoutShiftMainFrame: 0.005050243344477861,
                  },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.93,
            scoreDisplayMode: 'numeric',
            numericValue: 1637.7884,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1637.7884,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3372,
              items: [
                {
                  timing: 422,
                  timestamp: 1113954681181,
                  data: 'reports/companion/vocal-parkour/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 843,
                  timestamp: 1113955102681,
                  data: 'reports/companion/vocal-parkour/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1265,
                  timestamp: 1113955524181,
                  data: 'reports/companion/vocal-parkour/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1686,
                  timestamp: 1113955945681,
                  data: 'reports/companion/vocal-parkour/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 2108,
                  timestamp: 1113956367181,
                  data: 'reports/companion/vocal-parkour/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2529,
                  timestamp: 1113956788681,
                  data: 'reports/companion/vocal-parkour/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2951,
                  timestamp: 1113957210181,
                  data: 'reports/companion/vocal-parkour/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3372,
                  timestamp: 1113957631681,
                  data: 'reports/companion/vocal-parkour/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 2231.4555379098506,
            numericUnit: 'millisecond',
            displayValue: '2.2 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '4c09f9',
        url: 'https://games.cognotik.com/companion/vocal-parkour/video.html',
        $url: 'https://games.cognotik.com/companion/vocal-parkour/video.html',
        path: '/companion/vocal-parkour/video.html',
        definition: {
          name: 'companion-vocal-parkour-slug',
          path: '/companion/vocal-parkour/video.html',
        },
      },
      reportId: '4c09f9',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/vocal-parkour/video',
      artifactUrl: '/reports/companion/vocal-parkour/video',
      tasksTime: { inspectHtmlTask: 1797678952524, runLighthouseTask: 1797678969437 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Vocal Parkour — Video Demonstration · Cognotik Games',
          description:
            'A voice-powered rhythm game where you hiss, pop, hum, and trill along a scrolling track to hit incoming targets. It learns your own voice right in your browser, with no audio ever leaving your device.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 20,
        htmlSize: 11095,
        description:
          'A voice-powered rhythm game where you hiss, pop, hum, and trill along a scrolling track to hit incoming targets. It learns your own voice right in your browser, with no audio ever leaving your device.',
        title: 'Vocal Parkour — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.93 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:11.960Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '2 layout shifts found',
            metricSavings: { CLS: 0.004 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,2,DIV,1,DIV',
                    selector:
                      'main.pv-page-shell > div.pv-page-card > div.modal-body > div.modal-actions',
                    boundingRect: {
                      top: 769,
                      bottom: 879,
                      left: 49,
                      right: 363,
                      width: 314,
                      height: 110,
                    },
                    snippet: '<div class="modal-actions">',
                    nodeLabel: '▶\nPLAY NOW\nFull project page\n→',
                  },
                  score: 0.003161780814609504,
                },
                {
                  node: {
                    type: 'node',
                    lhId: 'page-3-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,1,DIV,0,VIDEO,a,#document-fragment,0,DIV,2,DIV,0,DIV,1,DIV',
                    selector: 'div.sizing-small > div > div.transparent > div',
                    boundingRect: { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 },
                    snippet: '<div pseudo="-internal-media-controls-button-panel">',
                    nodeLabel: '0:01/ 1:24',
                  },
                  score: 0.0005792473368443928,
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.75,
            scoreDisplayMode: 'numeric',
            numericValue: 3110.41665,
            numericUnit: 'millisecond',
            displayValue: '3.1 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0037410281514538967,
            numericUnit: 'unitless',
            displayValue: '0.004',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0037410281514538967,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.95,
            scoreDisplayMode: 'numeric',
            numericValue: 1571.2868000000003,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 0.95,
            scoreDisplayMode: 'numeric',
            numericValue: 3110.41665,
            numericUnit: 'millisecond',
            displayValue: '3.1 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3287,
              items: [
                {
                  timing: 411,
                  timestamp: 1113954142994,
                  data: 'reports/companion/vocal-parkour/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 822,
                  timestamp: 1113954553869,
                  data: 'reports/companion/vocal-parkour/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1233,
                  timestamp: 1113954964744,
                  data: 'reports/companion/vocal-parkour/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1644,
                  timestamp: 1113955375619,
                  data: 'reports/companion/vocal-parkour/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 2054,
                  timestamp: 1113955786494,
                  data: 'reports/companion/vocal-parkour/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2465,
                  timestamp: 1113956197369,
                  data: 'reports/companion/vocal-parkour/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2876,
                  timestamp: 1113956608244,
                  data: 'reports/companion/vocal-parkour/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3287,
                  timestamp: 1113957019119,
                  data: 'reports/companion/vocal-parkour/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1597.2760659477428,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 0.98,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '672428',
        url: 'https://games.cognotik.com/companion/wheres-wordy/video.html',
        $url: 'https://games.cognotik.com/companion/wheres-wordy/video.html',
        path: '/companion/wheres-wordy/video.html',
        definition: {
          name: 'companion-wheres-wordy-slug',
          path: '/companion/wheres-wordy/video.html',
        },
      },
      reportId: '672428',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/wheres-wordy/video',
      artifactUrl: '/reports/companion/wheres-wordy/video',
      tasksTime: { inspectHtmlTask: 1797678952609, runLighthouseTask: 1797678978136 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Where&#39;s Wordo — Video Demonstration · Cognotik Games',
          description:
            'Scan a bustling, storybook-style word cloud to spot real English words hidden among gobbledygook and sneaky misspellings before they drift, collide, and fade away.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 23,
        htmlSize: 11105,
        description:
          'Scan a bustling, storybook-style word cloud to spot real English words hidden among gobbledygook and sneaky misspellings before they drift, collide, and fade away.',
        title: 'Where&#39;s Wordo — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:20.547Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '2 layout shifts found',
            metricSavings: { CLS: 0.001 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-2-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,1,DIV,0,VIDEO,a,#document-fragment,0,DIV,2,DIV,0,DIV,1,DIV',
                    selector: 'div.sizing-small > div > div.transparent > div',
                    boundingRect: { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 },
                    snippet: '<div pseudo="-internal-media-controls-button-panel">',
                    nodeLabel: '0:01/ 0:59',
                  },
                  score: 0.0005792473368443928,
                },
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-SPAN',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,2,DIV,1,DIV,1,A,1,SPAN',
                    selector: 'div.modal-body > div.modal-actions > a.pv-action-link > span',
                    boundingRect: {
                      top: 816,
                      bottom: 840,
                      left: 182,
                      right: 196,
                      width: 14,
                      height: 24,
                    },
                    snippet: '<span aria-hidden="true">',
                    nodeLabel: '→',
                  },
                  score: 0.000001911890325286415,
                  subItems: {
                    type: 'subitems',
                    items: [
                      {
                        extra: {
                          type: 'url',
                          value:
                            'https://fonts.gstatic.com/s/fraunces/v40/6NU78FyLNQOQZAnv9bYEvDiIdE9Ea92uemAk_WBq8U_9v0c2Wa0KxC9TeP2Xz5c.woff2',
                        },
                        cause: 'Web font loaded',
                      },
                      {
                        extra: {
                          type: 'url',
                          value:
                            'https://fonts.gstatic.com/s/inter/v21/UcC73FwrK3iLTeHuS_nVMrMxCp50SjIa1ZL7W0Q5nw.woff2',
                        },
                        cause: 'Web font loaded',
                      },
                      {
                        extra: {
                          type: 'url',
                          value:
                            'https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPxDcwgknk-4.woff2',
                        },
                        cause: 'Web font loaded',
                      },
                    ],
                  },
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1603.0146,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0005811592271696793,
            numericUnit: 'unitless',
            displayValue: '0.001',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0005811592271696793,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.94,
            scoreDisplayMode: 'numeric',
            numericValue: 1603.0146,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1603.0146,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3000,
              items: [
                {
                  timing: 375,
                  timestamp: 1113962677742,
                  data: 'reports/companion/wheres-wordy/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 750,
                  timestamp: 1113963052742,
                  data: 'reports/companion/wheres-wordy/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1125,
                  timestamp: 1113963427742,
                  data: 'reports/companion/wheres-wordy/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1500,
                  timestamp: 1113963802742,
                  data: 'reports/companion/wheres-wordy/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1875,
                  timestamp: 1113964177742,
                  data: 'reports/companion/wheres-wordy/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2250,
                  timestamp: 1113964552742,
                  data: 'reports/companion/wheres-wordy/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2625,
                  timestamp: 1113964927742,
                  data: 'reports/companion/wheres-wordy/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3000,
                  timestamp: 1113965302742,
                  data: 'reports/companion/wheres-wordy/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1603.0146,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '313948',
        url: 'https://games.cognotik.com/companion/wordsearch/video.html',
        $url: 'https://games.cognotik.com/companion/wordsearch/video.html',
        path: '/companion/wordsearch/video.html',
        definition: { name: 'companion-wordsearch-slug', path: '/companion/wordsearch/video.html' },
      },
      reportId: '313948',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/wordsearch/video',
      artifactUrl: '/reports/companion/wordsearch/video',
      tasksTime: { inspectHtmlTask: 1797678952662, runLighthouseTask: 1797678970696 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Wordsearch — Video Demonstration · Cognotik Games',
          description:
            'Hunt hidden words on a square or honeycomb letter grid where the background letters form convincing fake word fragments in every direction — or clear endless cascading words in Collapse mode.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 23,
        htmlSize: 11159,
        description:
          'Hunt hidden words on a square or honeycomb letter grid where the background letters form convincing fake word fragments in every direction — or clear endless cascading words in Collapse mode.',
        title: 'Wordsearch — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:13.395Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '2 layout shifts found',
            metricSavings: { CLS: 0.028 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: 'page-1-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,2,DIV',
                    selector: 'body > main.pv-page-shell > div.pv-page-card > div.modal-body',
                    boundingRect: {
                      top: 526,
                      bottom: 951,
                      left: 21,
                      right: 391,
                      width: 370,
                      height: 424,
                    },
                    snippet: '<div class="modal-body">',
                    nodeLabel:
                      'Hunt hidden words on a square or honeycomb letter grid where the background let…',
                  },
                  score: 0.02689494217287989,
                },
                {
                  node: {
                    type: 'node',
                    lhId: 'page-6-DIV',
                    path: '1,HTML,1,BODY,3,MAIN,1,DIV,1,DIV,0,VIDEO,a,#document-fragment,0,DIV,2,DIV,0,DIV,1,DIV',
                    selector: 'div.sizing-small > div > div.transparent > div',
                    boundingRect: { top: 0, bottom: 0, left: 0, right: 0, width: 0, height: 0 },
                    snippet: '<div pseudo="-internal-media-controls-button-panel">',
                    nodeLabel: '0:01/ 0:56',
                  },
                  score: 0.0006817281521576893,
                },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1551.2604000000001,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.027576670325037578,
            numericUnit: 'unitless',
            displayValue: '0.028',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.027576670325037578,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.95,
            scoreDisplayMode: 'numeric',
            numericValue: 1551.2604000000001,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1551.2604000000001,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3206,
              items: [
                {
                  timing: 401,
                  timestamp: 1113955643742,
                  data: 'reports/companion/wordsearch/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 802,
                  timestamp: 1113956044492,
                  data: 'reports/companion/wordsearch/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1202,
                  timestamp: 1113956445242,
                  data: 'reports/companion/wordsearch/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1603,
                  timestamp: 1113956845992,
                  data: 'reports/companion/wordsearch/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 2004,
                  timestamp: 1113957246742,
                  data: 'reports/companion/wordsearch/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2405,
                  timestamp: 1113957647492,
                  data: 'reports/companion/wordsearch/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2805,
                  timestamp: 1113958048242,
                  data: 'reports/companion/wordsearch/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3206,
                  timestamp: 1113958448992,
                  data: 'reports/companion/wordsearch/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1747.2499898435212,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: 'e1afc8',
        url: 'https://games.cognotik.com/companion/xmas-cookies/video.html',
        $url: 'https://games.cognotik.com/companion/xmas-cookies/video.html',
        path: '/companion/xmas-cookies/video.html',
        definition: {
          name: 'companion-xmas-cookies-slug',
          path: '/companion/xmas-cookies/video.html',
        },
      },
      reportId: 'e1afc8',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/companion/xmas-cookies/video',
      artifactUrl: '/reports/companion/xmas-cookies/video',
      tasksTime: { inspectHtmlTask: 1797678952689, runLighthouseTask: 1797678970767 },
      seo: {
        favicon: '../../icon.png',
        og: {
          title: 'Xmas Cookies — Video Demonstration · Cognotik Games',
          description:
            'Scoop glossy marshmallow-coated cornflakes onto waxed paper, sculpt wreaths, trees, or letters with your fingers, and decorate them with cinnamon red hots, M&amp;M&#39;s, sprinkles, and piped icing.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 1,
        externalLinks: 23,
        htmlSize: 11208,
        description:
          'Scoop glossy marshmallow-coated cornflakes onto waxed paper, sculpt wreaths, trees, or letters with your fingers, and decorate them with cinnamon red hots, M&amp;M&#39;s, sprinkles, and piped icing.',
        title: 'Xmas Cookies — Video Demonstration · Cognotik Games',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.99 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:13.522Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 1,
            scoreDisplayMode: 'metricSavings',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '',
            metricSavings: { LCP: 0, FCP: 0 },
            details: { type: 'opportunity', headings: [], items: [], overallSavingsMs: 0 },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: null,
            scoreDisplayMode: 'notApplicable',
            metricSavings: { CLS: 0 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1560.9186,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'unitless',
            displayValue: '0',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0,
                  newEngineResult: { cumulativeLayoutShift: 0, cumulativeLayoutShiftMainFrame: 0 },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.95,
            scoreDisplayMode: 'numeric',
            numericValue: 1560.9186,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1560.9186,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3089,
              items: [
                {
                  timing: 386,
                  timestamp: 1113955704835,
                  data: 'reports/companion/xmas-cookies/video/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 772,
                  timestamp: 1113956090960,
                  data: 'reports/companion/xmas-cookies/video/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1158,
                  timestamp: 1113956477085,
                  data: 'reports/companion/xmas-cookies/video/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1545,
                  timestamp: 1113956863210,
                  data: 'reports/companion/xmas-cookies/video/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1931,
                  timestamp: 1113957249335,
                  data: 'reports/companion/xmas-cookies/video/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2317,
                  timestamp: 1113957635460,
                  data: 'reports/companion/xmas-cookies/video/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2703,
                  timestamp: 1113958021585,
                  data: 'reports/companion/xmas-cookies/video/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3089,
                  timestamp: 1113958407710,
                  data: 'reports/companion/xmas-cookies/video/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1691.8310958804511,
            numericUnit: 'millisecond',
            displayValue: '1.7 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 1,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '047475',
        url: 'https://games.cognotik.com/games/3d-checkers/',
        $url: 'https://games.cognotik.com/games/3d-checkers/',
        path: '/games/3d-checkers/',
        definition: { name: 'games-slug', path: '/games/3d-checkers/' },
      },
      reportId: '047475',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/games/3d-checkers',
      artifactUrl: '/reports/games/3d-checkers',
      tasksTime: { inspectHtmlTask: 1797678952702, runLighthouseTask: 1797678971165 },
      seo: {
        favicon: './apple-touch-icon.png',
        og: {
          title: '3D Checkers',
          description:
            'Move diagonally and leap over rival pieces to capture them across a stack of 3D boards. Spin, slice, or X-ray the stack to spot multi-level jump chains against…',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 0,
        externalLinks: 0,
        htmlSize: 20442,
        title: '3D Checkers',
        description:
          'Move diagonally and leap over rival pieces to capture them across a stack of 3D boards. Spin, slice, or X-ray the stack to spot multi-level jump chains against…',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 1 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 0.85 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 0.96 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:14.281Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 0,
            scoreDisplayMode: 'metricSavings',
            numericValue: 3856.004,
            numericUnit: 'millisecond',
            displayValue: 'Est savings of 3,860 ms',
            metricSavings: { LCP: 3850, FCP: 3850 },
            details: {
              type: 'opportunity',
              headings: [
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'wastedMs', valueType: 'timespanMs', label: 'Time Spent' },
              ],
              items: [
                { url: 'https://games.cognotik.com/games/3d-checkers/', wastedMs: 3856.004 },
                { url: 'https://games.cognotik.com/games/3d-checkers/', wastedMs: 0 },
              ],
              overallSavingsMs: 3856.004,
            },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: null,
            scoreDisplayMode: 'notApplicable',
            metricSavings: { CLS: 0 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 948.0039999999999,
            numericUnit: 'millisecond',
            displayValue: '0.9 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'unitless',
            displayValue: '0',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0,
                  newEngineResult: { cumulativeLayoutShift: 0, cumulativeLayoutShiftMainFrame: 0 },
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 948.0039999999999,
            numericUnit: 'millisecond',
            displayValue: '0.9 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 56,
            numericUnit: 'millisecond',
            displayValue: '60 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 75.5,
            numericUnit: 'millisecond',
            displayValue: '80 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 0.91,
            scoreDisplayMode: 'numeric',
            numericValue: 3676.004,
            numericUnit: 'millisecond',
            displayValue: '3.7 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3000,
              items: [
                {
                  timing: 375,
                  timestamp: 1113958035728,
                  data: 'reports/games/3d-checkers/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 750,
                  timestamp: 1113958410728,
                  data: 'reports/games/3d-checkers/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1125,
                  timestamp: 1113958785728,
                  data: 'reports/games/3d-checkers/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1500,
                  timestamp: 1113959160728,
                  data: 'reports/games/3d-checkers/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1875,
                  timestamp: 1113959535728,
                  data: 'reports/games/3d-checkers/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2250,
                  timestamp: 1113959910728,
                  data: 'reports/games/3d-checkers/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2625,
                  timestamp: 1113960285728,
                  data: 'reports/games/3d-checkers/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3000,
                  timestamp: 1113960660728,
                  data: 'reports/games/3d-checkers/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 948.0039999999999,
            numericUnit: 'millisecond',
            displayValue: '0.9 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors do not have a sufficient contrast ratio.',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 0,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: '1-0-BUTTON',
                    path: '1,HTML,1,BODY,2,DIV,4,SECTION,0,FORM,1,DIV,0,DIV,0,BUTTON',
                    selector:
                      'form#menu-form > div.variant-switcher > div#variant-toggle > button.active',
                    boundingRect: {
                      top: 116,
                      bottom: 160,
                      left: 31,
                      right: 203,
                      width: 172,
                      height: 44,
                    },
                    snippet:
                      '<button type="button" data-classic="0" class="active" aria-pressed="true">',
                    nodeLabel: 'Signature 3D',
                    explanation:
                      'Fix any of the following:\n  Element has insufficient color contrast of 4.44 (foreground color: #f2fcf4, background color: #008645, font size: 10.5pt (14px), font weight: normal). Expected contrast ratio of 4.5:1',
                  },
                },
                {
                  node: {
                    type: 'node',
                    lhId: '1-1-BUTTON',
                    path: '1,HTML,1,BODY,2,DIV,4,SECTION,0,FORM,12,DIV,4,BUTTON',
                    selector: 'section#menu > form#menu-form > div.actions > button#menu-start',
                    boundingRect: {
                      top: 750,
                      bottom: 794,
                      left: 332,
                      right: 381,
                      width: 49,
                      height: 44,
                    },
                    snippet: '<button type="submit" id="menu-start" class="primary">',
                    nodeLabel: 'Play',
                    explanation:
                      'Fix any of the following:\n  Element has insufficient color contrast of 4.44 (foreground color: #f2fcf4, background color: #008645, font size: 10.5pt (14px), font weight: normal). Expected contrast ratio of 4.5:1',
                  },
                },
              ],
              debugData: {
                type: 'debugdata',
                impact: 'serious',
                tags: [
                  'cat.color',
                  'wcag2aa',
                  'wcag143',
                  'TTv5',
                  'TT13.c',
                  'EN-301-549',
                  'EN-9.1.4.3',
                  'ACT',
                  'RGAAv4',
                  'RGAA-3.2.1',
                ],
              },
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements do not have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: 0,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: '1-2-INPUT',
                    path: '1,HTML,1,BODY,2,DIV,0,ASIDE,1,SECTION,0,INPUT',
                    selector: 'div#hud > aside#side-panel > section#card-red > input.name',
                    boundingRect: {
                      top: 85,
                      bottom: 104,
                      left: 31,
                      right: 385,
                      width: 354,
                      height: 19,
                    },
                    snippet: '<input class="name" data-key="redName" value="Red">',
                    nodeLabel: 'div#hud > aside#side-panel > section#card-red > input.name',
                    explanation:
                      'Fix any of the following:\n  Element does not have an implicit (wrapped) <label>\n  Element does not have an explicit <label>\n  aria-label attribute does not exist or is empty\n  aria-labelledby attribute does not exist, references elements that do not exist or references elements that are empty\n  Element has no title attribute\n  Element has no placeholder attribute\n  Element\'s default semantics were not overridden with role="none" or role="presentation"',
                  },
                },
                {
                  node: {
                    type: 'node',
                    lhId: '1-3-INPUT',
                    path: '1,HTML,1,BODY,2,DIV,0,ASIDE,2,SECTION,0,INPUT',
                    selector: 'div#hud > aside#side-panel > section#card-black > input.name',
                    boundingRect: {
                      top: 121,
                      bottom: 140,
                      left: 31,
                      right: 385,
                      width: 354,
                      height: 19,
                    },
                    snippet: '<input class="name" data-key="blackName" value="Black">',
                    nodeLabel: 'div#hud > aside#side-panel > section#card-black > input.name',
                    explanation:
                      'Fix any of the following:\n  Element does not have an implicit (wrapped) <label>\n  Element does not have an explicit <label>\n  aria-label attribute does not exist or is empty\n  aria-labelledby attribute does not exist, references elements that do not exist or references elements that are empty\n  Element has no title attribute\n  Element has no placeholder attribute\n  Element\'s default semantics were not overridden with role="none" or role="presentation"',
                  },
                },
                {
                  node: {
                    type: 'node',
                    lhId: '1-4-INPUT',
                    path: '1,HTML,1,BODY,2,DIV,4,SECTION,0,FORM,11,DIV,1,SPAN,0,INPUT',
                    selector: 'form#menu-form > div.row > span > input',
                    boundingRect: {
                      top: 707,
                      bottom: 734,
                      left: 185,
                      right: 281,
                      width: 96,
                      height: 27,
                    },
                    snippet: '<input type="text" name="redName" size="8">',
                    nodeLabel: 'form#menu-form > div.row > span > input',
                    explanation:
                      'Fix any of the following:\n  Element does not have an implicit (wrapped) <label>\n  Element does not have an explicit <label>\n  aria-label attribute does not exist or is empty\n  aria-labelledby attribute does not exist, references elements that do not exist or references elements that are empty\n  Element has no title attribute\n  Element has no placeholder attribute\n  Element\'s default semantics were not overridden with role="none" or role="presentation"',
                  },
                },
                {
                  node: {
                    type: 'node',
                    lhId: '1-5-INPUT',
                    path: '1,HTML,1,BODY,2,DIV,4,SECTION,0,FORM,11,DIV,1,SPAN,1,INPUT',
                    selector: 'form#menu-form > div.row > span > input',
                    boundingRect: {
                      top: 707,
                      bottom: 734,
                      left: 285,
                      right: 381,
                      width: 96,
                      height: 27,
                    },
                    snippet: '<input type="text" name="blackName" size="8">',
                    nodeLabel: 'form#menu-form > div.row > span > input',
                    explanation:
                      'Fix any of the following:\n  Element does not have an implicit (wrapped) <label>\n  Element does not have an explicit <label>\n  aria-label attribute does not exist or is empty\n  aria-labelledby attribute does not exist, references elements that do not exist or references elements that are empty\n  Element has no title attribute\n  Element has no placeholder attribute\n  Element\'s default semantics were not overridden with role="none" or role="presentation"',
                  },
                },
              ],
              debugData: {
                type: 'debugdata',
                impact: 'critical',
                tags: [
                  'cat.forms',
                  'wcag2a',
                  'wcag412',
                  'section508',
                  'section508.22.n',
                  'TTv5',
                  'TT5.c',
                  'EN-301-549',
                  'EN-9.4.1.2',
                  'ACT',
                  'RGAAv4',
                  'RGAA-11.1.1',
                ],
              },
            },
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'Browser errors were logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 0,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [
                {
                  source: 'exception',
                  description:
                    'Error: THREE.WebGLRenderer: Error creating WebGL context.\n    at new WebGLRenderer (https://games.cognotik.com/lib/xr/vendor/three/three.module.js:16458:13)\n    at new SceneManager (https://games.cognotik.com/games/3d-checkers/src/render/SceneManager.js:26:21)\n    at https://games.cognotik.com/games/3d-checkers/src/main.js:279:15',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.module.js',
                    urlProvider: 'network',
                    line: 16457,
                    column: 12,
                  },
                },
                {
                  source: 'exception',
                  description:
                    'Error: THREE.WebGLRenderer: Error creating WebGL context.\n    at new WebGLRenderer (https://games.cognotik.com/lib/xr/vendor/three/three.module.js:16458:13)\n    at new SceneManager (https://games.cognotik.com/games/3d-checkers/src/render/SceneManager.js:26:21)\n    at https://games.cognotik.com/games/3d-checkers/src/main.js:279:15',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.module.js',
                    urlProvider: 'network',
                    line: 16457,
                    column: 12,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: THREE.WebGLRenderer: Error creating WebGL context.',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: THREE.WebGLRenderer: Error creating WebGL context.',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
              ],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 0.95,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '2f893e',
        url: 'https://games.cognotik.com/games/chromatic-balls/',
        $url: 'https://games.cognotik.com/games/chromatic-balls/',
        path: '/games/chromatic-balls/',
        definition: { name: 'games-slug', path: '/games/chromatic-balls/' },
      },
      reportId: '2f893e',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/games/chromatic-balls',
      artifactUrl: '/reports/games/chromatic-balls',
      tasksTime: { inspectHtmlTask: 1797678952799, runLighthouseTask: 1797678979108 },
      seo: {
        favicon: './favicon.svg',
        og: {
          title: 'Chromatic Balls',
          description:
            'Fuse Golf, Pool, Billiards, Bowling, Shuffleboard, and Pinball on one live chromatic tabletop — aim with English spin, smash pin Strikes, park Shuffleboard…',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 0,
        externalLinks: 0,
        htmlSize: 12520,
        title: 'Chromatic Balls',
        description:
          'Fuse Golf, Pool, Billiards, Bowling, Shuffleboard, and Pinball on one live chromatic tabletop — aim with English spin, smash pin Strikes, park Shuffleboard…',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.81 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 0.86 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 0.96 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:21.225Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 0,
            scoreDisplayMode: 'metricSavings',
            numericValue: 3921.4135,
            numericUnit: 'millisecond',
            displayValue: 'Est savings of 3,920 ms',
            metricSavings: { LCP: 3900, FCP: 3900 },
            details: {
              type: 'opportunity',
              headings: [
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'wastedMs', valueType: 'timespanMs', label: 'Time Spent' },
              ],
              items: [
                { url: 'https://games.cognotik.com/games/chromatic-balls/', wastedMs: 3921.4135 },
                { url: 'https://games.cognotik.com/games/chromatic-balls/', wastedMs: 0 },
              ],
              overallSavingsMs: 3921.4135,
            },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 0,
            scoreDisplayMode: 'metricSavings',
            displayValue: '2 layout shifts found',
            metricSavings: { CLS: 0.392 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [{ score: 0.2209523086269745 }, { score: 0.170959891047609 }],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 945.4135,
            numericUnit: 'millisecond',
            displayValue: '0.9 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 0.26,
            scoreDisplayMode: 'numeric',
            numericValue: 0.39191219967458346,
            numericUnit: 'unitless',
            displayValue: '0.392',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.39191219967458346,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 945.4135,
            numericUnit: 'millisecond',
            displayValue: '0.9 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 19,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 945.4135000000001,
            numericUnit: 'millisecond',
            displayValue: '0.9 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3000,
              items: [
                {
                  timing: 375,
                  timestamp: 1113964663936,
                  data: 'reports/games/chromatic-balls/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 750,
                  timestamp: 1113965038936,
                  data: 'reports/games/chromatic-balls/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1125,
                  timestamp: 1113965413936,
                  data: 'reports/games/chromatic-balls/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1500,
                  timestamp: 1113965788936,
                  data: 'reports/games/chromatic-balls/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1875,
                  timestamp: 1113966163936,
                  data: 'reports/games/chromatic-balls/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2250,
                  timestamp: 1113966538936,
                  data: 'reports/games/chromatic-balls/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2625,
                  timestamp: 1113966913936,
                  data: 'reports/games/chromatic-balls/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3000,
                  timestamp: 1113967288936,
                  data: 'reports/games/chromatic-balls/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 0.96,
            scoreDisplayMode: 'numeric',
            numericValue: 2761.273543061497,
            numericUnit: 'millisecond',
            displayValue: '2.8 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors do not have a sufficient contrast ratio.',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 0,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: '1-2-SPAN',
                    path: '1,HTML,1,BODY,1,HEADER,0,DIV,1,SPAN',
                    selector: 'body > header.topbar > div.brand-group > span#hud-mode-badge',
                    boundingRect: {
                      top: 45,
                      bottom: 72,
                      left: 246,
                      right: 322,
                      width: 76,
                      height: 27,
                    },
                    snippet: '<span id="hud-mode-badge" class="mode-badge">',
                    nodeLabel: 'CIRCUIT',
                    explanation:
                      'Fix any of the following:\n  Element has insufficient color contrast of 4.01 (foreground color: #fb7c70, background color: #204269, font size: 9.4pt (12.48px), font weight: bold). Expected contrast ratio of 4.5:1',
                  },
                },
                {
                  node: {
                    type: 'node',
                    lhId: '1-3-SPAN',
                    path: '1,HTML,1,BODY,2,MAIN,0,DIV,0,SPAN',
                    selector: 'body > main.arena-shell > div.rule-strip > span#pill-sports',
                    boundingRect: {
                      top: 202,
                      bottom: 225,
                      left: 103,
                      right: 199,
                      width: 96,
                      height: 23,
                    },
                    snippet: '<span id="pill-sports" class="rule-pill pill-portal">',
                    nodeLabel: 'GOLF · POOL',
                    explanation:
                      'Fix any of the following:\n  Element has insufficient color contrast of 4.24 (foreground color: #dc9a12, background color: #204269, font size: 8.4pt (11.2px), font weight: bold). Expected contrast ratio of 4.5:1',
                  },
                },
                {
                  node: {
                    type: 'node',
                    lhId: '1-4-SPAN',
                    path: '1,HTML,1,BODY,2,MAIN,0,DIV,3,SPAN',
                    selector: 'body > main.arena-shell > div.rule-strip > span#pill-spectrum',
                    boundingRect: {
                      top: 233,
                      bottom: 256,
                      left: 112,
                      right: 300,
                      width: 187,
                      height: 23,
                    },
                    snippet: '<span id="pill-spectrum" class="rule-pill pill-spectrum">',
                    nodeLabel: 'Main Menu → Jungle Biome',
                    explanation:
                      'Fix any of the following:\n  Element has insufficient color contrast of 4.01 (foreground color: #fb7c70, background color: #204269, font size: 8.4pt (11.2px), font weight: bold). Expected contrast ratio of 4.5:1',
                  },
                },
              ],
              debugData: {
                type: 'debugdata',
                impact: 'serious',
                tags: [
                  'cat.color',
                  'wcag2aa',
                  'wcag143',
                  'TTv5',
                  'TT13.c',
                  'EN-301-549',
                  'EN-9.1.4.3',
                  'ACT',
                  'RGAAv4',
                  'RGAA-3.2.1',
                ],
              },
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'Browser errors were logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 0,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/games/chromatic-balls/vendor/three.module.js',
                    urlProvider: 'network',
                    line: 26146,
                    column: 14,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/games/chromatic-balls/vendor/three.module.js',
                    urlProvider: 'network',
                    line: 26146,
                    column: 14,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/games/chromatic-balls/vendor/three.module.js',
                    urlProvider: 'network',
                    line: 26146,
                    column: 14,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/games/chromatic-balls/vendor/three.module.js',
                    urlProvider: 'network',
                    line: 26146,
                    column: 14,
                  },
                },
                {
                  source: 'console.error',
                  description: 'THREE.WebGLRenderer: Error creating WebGL context.',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/games/chromatic-balls/vendor/three.module.js',
                    urlProvider: 'network',
                    line: 25795,
                    column: 14,
                  },
                },
                {
                  source: 'console.error',
                  description: 'THREE.WebGLRenderer: Error creating WebGL context.',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/games/chromatic-balls/vendor/three.module.js',
                    urlProvider: 'network',
                    line: 25795,
                    column: 14,
                  },
                },
              ],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: {
            details: {
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: '1-0-DIV',
                    path: '1,HTML,1,BODY,2,MAIN,1,DIV,7,DIV',
                    selector: 'body > main.arena-shell > div.stage-wrap > div#overlay',
                    boundingRect: {
                      top: 262,
                      bottom: 823,
                      left: 0,
                      right: 412,
                      width: 412,
                      height: 561,
                    },
                    snippet: '<div id="overlay" class="overlay" role="dialog" aria-modal="false">',
                    nodeLabel:
                      '6-SPORT TABLETOP PHYSICS\n\nChromatic Balls\n\nFuse Golf, Pool, Billiards, Bowling,…',
                    explanation:
                      'Fix any of the following:\n  aria-label attribute does not exist or is empty\n  aria-labelledby attribute does not exist, references elements that do not exist or references elements that are empty\n  Element has no title attribute',
                  },
                },
                {
                  node: {
                    type: 'node',
                    lhId: '1-1-DIV',
                    path: '1,HTML,1,BODY,2,MAIN,1,DIV,3,DIV,1,DIV',
                    selector: 'main.arena-shell > div.stage-wrap > div#spin-widget > div#spin-pad',
                    boundingRect: {
                      top: 675,
                      bottom: 729,
                      left: 18,
                      right: 72,
                      width: 54,
                      height: 54,
                    },
                    snippet:
                      '<div id="spin-pad" class="spin-pad" role="slider" aria-label="Cue Ball Spin">',
                    nodeLabel: 'Cue Ball Spin',
                    explanation:
                      'Fix any of the following:\n  Required ARIA attribute not present: aria-valuenow',
                  },
                },
              ],
            },
            displayValue: 2,
            score: 0,
          },
        },
        score: 0.91,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '68ff04',
        url: 'https://games.cognotik.com/games/chromatic-invaders/',
        $url: 'https://games.cognotik.com/games/chromatic-invaders/',
        path: '/games/chromatic-invaders/',
        definition: { name: 'games-slug', path: '/games/chromatic-invaders/' },
      },
      reportId: '68ff04',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/games/chromatic-invaders',
      artifactUrl: '/reports/games/chromatic-invaders',
      tasksTime: { inspectHtmlTask: 1797678952840, runLighthouseTask: 1797678980278 },
      seo: {
        favicon: './apple-touch-icon.png',
        og: {
          title: 'Chromatic Invaders',
          description:
            'Orbit a glowing planet to fend off descending invader shells as live colors and music react to your play, bending shots around destroyable gravity pods and…',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 0,
        externalLinks: 0,
        htmlSize: 10399,
        title: 'Chromatic Invaders',
        description:
          'Orbit a glowing planet to fend off descending invader shells as live colors and music react to your play, bending shots around destroyable gravity pods and…',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.84 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 0.96 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:22.421Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 0,
            scoreDisplayMode: 'metricSavings',
            numericValue: 2434.8444,
            numericUnit: 'millisecond',
            displayValue: 'Est savings of 2,430 ms',
            metricSavings: { LCP: 2450, FCP: 2450 },
            details: {
              type: 'opportunity',
              headings: [
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'wastedMs', valueType: 'timespanMs', label: 'Time Spent' },
              ],
              items: [
                {
                  url: 'https://games.cognotik.com/games/chromatic-invaders/',
                  wastedMs: 2434.8444,
                },
                { url: 'https://games.cognotik.com/games/chromatic-invaders/', wastedMs: 0 },
              ],
              overallSavingsMs: 2434.8444,
            },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 0,
            scoreDisplayMode: 'metricSavings',
            displayValue: '3 layout shifts found',
            metricSavings: { CLS: 0.32 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                { score: 0.2493734811664642 },
                { score: 0.04300736703784097 },
                { score: 0.02794653705953827 },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 945.8444,
            numericUnit: 'millisecond',
            displayValue: '0.9 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 0.36,
            scoreDisplayMode: 'numeric',
            numericValue: 0.32032738526384347,
            numericUnit: 'unitless',
            displayValue: '0.32',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.32032738526384347,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 945.8444,
            numericUnit: 'millisecond',
            displayValue: '0.9 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 16,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 945.8444,
            numericUnit: 'millisecond',
            displayValue: '0.9 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3000,
              items: [
                {
                  timing: 375,
                  timestamp: 1113965774247,
                  data: 'reports/games/chromatic-invaders/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 750,
                  timestamp: 1113966149247,
                  data: 'reports/games/chromatic-invaders/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1125,
                  timestamp: 1113966524247,
                  data: 'reports/games/chromatic-invaders/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1500,
                  timestamp: 1113966899247,
                  data: 'reports/games/chromatic-invaders/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1875,
                  timestamp: 1113967274247,
                  data: 'reports/games/chromatic-invaders/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2250,
                  timestamp: 1113967649247,
                  data: 'reports/games/chromatic-invaders/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2625,
                  timestamp: 1113968024247,
                  data: 'reports/games/chromatic-invaders/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3000,
                  timestamp: 1113968399247,
                  data: 'reports/games/chromatic-invaders/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 2306.168975759144,
            numericUnit: 'millisecond',
            displayValue: '2.3 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: {
            details: {
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: '1-0-DIV',
                    path: '1,HTML,1,BODY,2,MAIN,1,DIV,2,DIV',
                    selector: 'body > main.arena-shell > div.stage-wrap > div#overlay',
                    boundingRect: {
                      top: 268,
                      bottom: 810,
                      left: 13,
                      right: 399,
                      width: 386,
                      height: 542,
                    },
                    snippet: '<div id="overlay" class="overlay" role="dialog" aria-modal="false">',
                    nodeLabel:
                      'PLANETARY DEFENDER\n\nChromatic Invaders\n\nOrbit your planet, curve shots with ang…',
                    explanation:
                      'Fix any of the following:\n  aria-label attribute does not exist or is empty\n  aria-labelledby attribute does not exist, references elements that do not exist or references elements that are empty\n  Element has no title attribute',
                  },
                },
              ],
            },
            displayValue: 1,
            score: 0,
          },
        },
        score: 0.95,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '06176d',
        url: 'https://games.cognotik.com/games/mineminer/',
        $url: 'https://games.cognotik.com/games/mineminer/',
        path: '/games/mineminer/',
        definition: { name: 'games-slug', path: '/games/mineminer/' },
      },
      reportId: '06176d',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/games/mineminer',
      artifactUrl: '/reports/games/mineminer',
      tasksTime: { inspectHtmlTask: 1797678952876, runLighthouseTask: 1797678980611 },
      seo: {
        favicon: './apple-touch-icon.png',
        og: {
          title: 'MineMiner',
          description:
            'Chip away at a 3D stone vault block by block, reading glowing number clues floating in mid-air to mark and defuse hidden mines — from above or right inside the…',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 0,
        externalLinks: 0,
        htmlSize: 7375,
        title: 'MineMiner',
        description:
          'Chip away at a 3D stone vault block by block, reading glowing number clues floating in mid-air to mark and defuse hidden mines — from above or right inside the…',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 1 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 0.96 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:22.731Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 0,
            scoreDisplayMode: 'metricSavings',
            numericValue: 4830.061299999999,
            numericUnit: 'millisecond',
            displayValue: 'Est savings of 4,830 ms',
            metricSavings: { LCP: 4850, FCP: 4850 },
            details: {
              type: 'opportunity',
              headings: [
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'wastedMs', valueType: 'timespanMs', label: 'Time Spent' },
              ],
              items: [
                { url: 'https://games.cognotik.com/games/mineminer/', wastedMs: 4830.061299999999 },
                { url: 'https://games.cognotik.com/games/mineminer/', wastedMs: 0 },
              ],
              overallSavingsMs: 4830.061299999999,
            },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 1,
            scoreDisplayMode: 'informative',
            displayValue: '1 layout shift found',
            metricSavings: { CLS: 0 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [{ score: 0.0001813806420986534 }],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 941.0613,
            numericUnit: 'millisecond',
            displayValue: '0.9 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0.0001813806420986534,
            numericUnit: 'unitless',
            displayValue: '0',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.0001813806420986534,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 941.0613,
            numericUnit: 'millisecond',
            displayValue: '0.9 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 78,
            numericUnit: 'millisecond',
            displayValue: '80 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 958.0613000000001,
            numericUnit: 'millisecond',
            displayValue: '1.0 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3000,
              items: [
                {
                  timing: 375,
                  timestamp: 1113966060100,
                  data: 'reports/games/mineminer/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 750,
                  timestamp: 1113966435100,
                  data: 'reports/games/mineminer/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1125,
                  timestamp: 1113966810100,
                  data: 'reports/games/mineminer/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1500,
                  timestamp: 1113967185100,
                  data: 'reports/games/mineminer/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1875,
                  timestamp: 1113967560100,
                  data: 'reports/games/mineminer/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2250,
                  timestamp: 1113967935100,
                  data: 'reports/games/mineminer/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2625,
                  timestamp: 1113968310100,
                  data: 'reports/games/mineminer/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3000,
                  timestamp: 1113968685100,
                  data: 'reports/games/mineminer/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1927.2251703399093,
            numericUnit: 'millisecond',
            displayValue: '1.9 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'Browser errors were logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 0,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [
                {
                  source: 'exception',
                  description:
                    'Error: THREE.WebGLRenderer: Error creating WebGL context.\n    at new WebGLRenderer (https://games.cognotik.com/lib/xr/vendor/three/three.module.js:16458:13)\n    at new SceneRig (https://games.cognotik.com/games/mineminer/src/render/Scene.js:14:21)\n    at new App (https://games.cognotik.com/games/mineminer/src/core/App.js:117:16)\n    at https://games.cognotik.com/games/mineminer/src/main.js:7:20',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.module.js',
                    urlProvider: 'network',
                    line: 16457,
                    column: 12,
                  },
                },
                {
                  source: 'exception',
                  description:
                    'Error: THREE.WebGLRenderer: Error creating WebGL context.\n    at new WebGLRenderer (https://games.cognotik.com/lib/xr/vendor/three/three.module.js:16458:13)\n    at new SceneRig (https://games.cognotik.com/games/mineminer/src/render/Scene.js:14:21)\n    at new App (https://games.cognotik.com/games/mineminer/src/core/App.js:117:16)\n    at https://games.cognotik.com/games/mineminer/src/main.js:7:20',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.module.js',
                    urlProvider: 'network',
                    line: 16457,
                    column: 12,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: THREE.WebGLRenderer: Error creating WebGL context.',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: THREE.WebGLRenderer: Error creating WebGL context.',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
              ],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 0.99,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: 'ad3fd6',
        url: 'https://games.cognotik.com/games/number-crush/',
        $url: 'https://games.cognotik.com/games/number-crush/',
        path: '/games/number-crush/',
        definition: { name: 'games-slug', path: '/games/number-crush/' },
      },
      reportId: 'ad3fd6',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/games/number-crush',
      artifactUrl: '/reports/games/number-crush',
      tasksTime: { inspectHtmlTask: 1797678952884, runLighthouseTask: 1797678980358 },
      seo: {
        favicon: './apple-touch-icon.png',
        og: {
          title: 'Number Crush',
          description:
            'Drag across connected number tiles on a honeycomb board to make chains that add up, multiply, or follow a pattern. Clear tiles, watch fresh numbers drop in,…',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 0,
        externalLinks: 0,
        htmlSize: 15296,
        title: 'NUMBER CRUSH — Arcade',
        description:
          'Drag across connected number tiles on a honeycomb board to make chains that add up, multiply, or follow a pattern. Clear tiles, watch fresh numbers drop in,…',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.93 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 0.98 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:22.501Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 0,
            scoreDisplayMode: 'metricSavings',
            numericValue: 3193.5522,
            numericUnit: 'millisecond',
            displayValue: 'Est savings of 3,190 ms',
            metricSavings: { LCP: 3200, FCP: 3200 },
            details: {
              type: 'opportunity',
              headings: [
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'wastedMs', valueType: 'timespanMs', label: 'Time Spent' },
              ],
              items: [
                { url: 'https://games.cognotik.com/games/number-crush/', wastedMs: 3193.5522 },
                { url: 'https://games.cognotik.com/games/number-crush/', wastedMs: 0 },
              ],
              overallSavingsMs: 3193.5522,
            },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 0,
            scoreDisplayMode: 'metricSavings',
            displayValue: '4 layout shifts found',
            metricSavings: { CLS: 0.155 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                { score: 0.0911300121506683 },
                { score: 0.02794653705953827 },
                { score: 0.02794653705953827 },
                { score: 0.00840222101986634 },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.99,
            scoreDisplayMode: 'numeric',
            numericValue: 1574.8309,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 0.74,
            scoreDisplayMode: 'numeric',
            numericValue: 0.15542530728961118,
            numericUnit: 'unitless',
            displayValue: '0.155',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.15542530728961118,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.94,
            scoreDisplayMode: 'numeric',
            numericValue: 1574.8309,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 17,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1574.8309,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3000,
              items: [
                {
                  timing: 375,
                  timestamp: 1113965768605,
                  data: 'reports/games/number-crush/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 750,
                  timestamp: 1113966143605,
                  data: 'reports/games/number-crush/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1125,
                  timestamp: 1113966518605,
                  data: 'reports/games/number-crush/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1500,
                  timestamp: 1113966893605,
                  data: 'reports/games/number-crush/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1875,
                  timestamp: 1113967268605,
                  data: 'reports/games/number-crush/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2250,
                  timestamp: 1113967643605,
                  data: 'reports/games/number-crush/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2625,
                  timestamp: 1113968018605,
                  data: 'reports/games/number-crush/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3000,
                  timestamp: 1113968393605,
                  data: 'reports/games/number-crush/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1574.8309,
            numericUnit: 'millisecond',
            displayValue: '1.6 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 0.98,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: 'b3ee99',
        url: 'https://games.cognotik.com/games/spacelike-knots/',
        $url: 'https://games.cognotik.com/games/spacelike-knots/',
        path: '/games/spacelike-knots/',
        definition: { name: 'games-slug', path: '/games/spacelike-knots/' },
      },
      reportId: 'b3ee99',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/games/spacelike-knots',
      artifactUrl: '/reports/games/spacelike-knots',
      tasksTime: { inspectHtmlTask: 1797678952901, runLighthouseTask: 1797678981200 },
      seo: {
        favicon: '/favicon.ico',
        og: {
          title: 'Knot Coaster',
          description:
            'Sculpt 3D knotted roller coasters, tilt gravity to carve underground tunnels and overhead near-misses, and hop into the front seat in 3D or VR.',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 0,
        externalLinks: 0,
        htmlSize: 29134,
        title: 'Knot Coaster',
        description:
          'Sculpt 3D knotted roller coasters, tilt lightcones to carve underground tunnels and headchoppers, and ride your track in first-person 3D or VR.',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.34 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 0.85 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 0.96 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:23.239Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 0,
            scoreDisplayMode: 'metricSavings',
            numericValue: 3631.2437,
            numericUnit: 'millisecond',
            displayValue: 'Est savings of 3,630 ms',
            metricSavings: { LCP: 3650, FCP: 3650 },
            details: {
              type: 'opportunity',
              headings: [
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'wastedMs', valueType: 'timespanMs', label: 'Time Spent' },
              ],
              items: [
                { url: 'https://games.cognotik.com/games/spacelike-knots/', wastedMs: 3631.2437 },
                {
                  url: 'https://games.cognotik.com/games/spacelike-knots/?gn=0.99%2C0.04%2C0.15',
                  wastedMs: 0,
                },
              ],
              overallSavingsMs: 3631.2437,
            },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 0,
            scoreDisplayMode: 'metricSavings',
            displayValue: '3 layout shifts found',
            metricSavings: { CLS: 0.199 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [
                { score: 0.1993106671537359 },
                {
                  score: 0.1034895200486027,
                  subItems: {
                    type: 'subitems',
                    items: [
                      {
                        extra: {
                          type: 'url',
                          value:
                            'https://fonts.gstatic.com/s/jetbrainsmono/v24/tDbv2o-flEEny0FZhsfKu5WU4zr3E_BX0PnT8RD8yKwBNntkaToggR7BYRbKPxDcwgknk-4.woff2',
                        },
                        cause: 'Web font loaded',
                      },
                    ],
                  },
                },
                { score: 0.02916160388821385 },
              ],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.08,
            scoreDisplayMode: 'numeric',
            numericValue: 6617.031373880024,
            numericUnit: 'millisecond',
            displayValue: '6.6 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 0.62,
            scoreDisplayMode: 'numeric',
            numericValue: 0.1993106671537359,
            numericUnit: 'unitless',
            displayValue: '0.199',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.1993106671537359,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 0.44,
            scoreDisplayMode: 'numeric',
            numericValue: 3154.1735999999996,
            numericUnit: 'millisecond',
            displayValue: '3.2 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 0.12,
            scoreDisplayMode: 'numeric',
            numericValue: 1628,
            numericUnit: 'millisecond',
            displayValue: '1,630 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 0,
            scoreDisplayMode: 'numeric',
            numericValue: 906,
            numericUnit: 'millisecond',
            displayValue: '910 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 0.57,
            scoreDisplayMode: 'numeric',
            numericValue: 6617.031373880025,
            numericUnit: 'millisecond',
            displayValue: '6.6 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3000,
              items: [
                {
                  timing: 375,
                  timestamp: 1113968295199,
                  data: 'reports/games/spacelike-knots/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 750,
                  timestamp: 1113968670199,
                  data: 'reports/games/spacelike-knots/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1125,
                  timestamp: 1113969045199,
                  data: 'reports/games/spacelike-knots/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1500,
                  timestamp: 1113969420199,
                  data: 'reports/games/spacelike-knots/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1875,
                  timestamp: 1113969795199,
                  data: 'reports/games/spacelike-knots/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2250,
                  timestamp: 1113970170199,
                  data: 'reports/games/spacelike-knots/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2625,
                  timestamp: 1113970545199,
                  data: 'reports/games/spacelike-knots/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3000,
                  timestamp: 1113970920199,
                  data: 'reports/games/spacelike-knots/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 0.81,
            scoreDisplayMode: 'numeric',
            numericValue: 3961.0597048610784,
            numericUnit: 'millisecond',
            displayValue: '4.0 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors do not have a sufficient contrast ratio.',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 0,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: '1-0-BUTTON',
                    path: '1,HTML,1,BODY,2,HEADER,1,DIV,0,DIV,7,BUTTON',
                    selector:
                      'header.app-topbar > div.header-right > div#dock-toolbar > button.dock-toolbar-btn',
                    boundingRect: {
                      top: 190,
                      bottom: 215,
                      left: 192,
                      right: 286,
                      width: 94,
                      height: 25,
                    },
                    snippet: '<button type="button" class="dock-toolbar-btn dock-reset-btn">',
                    nodeLabel: 'RESET LAYOUT',
                    explanation:
                      'Fix any of the following:\n  Element has insufficient color contrast of 3.46 (foreground color: #c77700, background color: #ffffff, font size: 7.8pt (10.4px), font weight: normal). Expected contrast ratio of 4.5:1',
                  },
                  subItems: {
                    type: 'subitems',
                    items: [
                      {
                        relatedNode: {
                          type: 'node',
                          lhId: '1-1-HEADER',
                          path: '1,HTML,1,BODY,2,HEADER',
                          selector: 'body > header.app-topbar',
                          boundingRect: {
                            top: 0,
                            bottom: 222,
                            left: 0,
                            right: 412,
                            width: 412,
                            height: 222,
                          },
                          snippet: '<header class="app-topbar">',
                          nodeLabel:
                            'COASTER\nSPLIT LAB\nCLASSIC MODE\nSOUND: ON\nTRACK & RIDE\nROLLER COASTER 3D\nGROUND …',
                        },
                      },
                    ],
                  },
                },
                {
                  node: {
                    type: 'node',
                    lhId: '1-2-BUTTON',
                    path: '1,HTML,1,BODY,3,MAIN,0,DIV,0,DIV,0,DIV,1,DIV,0,SECTION,1,DIV,0,BUTTON',
                    selector:
                      'div.dock-stack-body > section#panel-track-ride > div#coaster-preset-grid > button.btn-primary',
                    boundingRect: {
                      top: 352,
                      bottom: 393,
                      left: 23,
                      right: 115,
                      width: 92,
                      height: 41,
                    },
                    snippet:
                      '<button type="button" class="btn-primary coaster-sm-btn" data-coaster-preset="sub-trefoil">',
                    nodeLabel: 'SUBTERRANEAN TREFOIL',
                    explanation:
                      'Fix any of the following:\n  Element has insufficient color contrast of 4.37 (foreground color: #000000, background color: #0277bd, font size: 7.8pt (10.4px), font weight: normal). Expected contrast ratio of 4.5:1',
                  },
                },
                {
                  node: {
                    type: 'node',
                    lhId: '1-3-BUTTON',
                    path: '1,HTML,1,BODY,3,MAIN,0,DIV,0,DIV,0,DIV,1,DIV,0,SECTION,2,DIV,0,BUTTON',
                    selector:
                      'div.dock-stack-body > section#panel-track-ride > div.button-group > button#btn-relax-track',
                    boundingRect: {
                      top: 509,
                      bottom: 564,
                      left: 23,
                      right: 72,
                      width: 49,
                      height: 55,
                    },
                    snippet:
                      '<button type="button" id="btn-relax-track" class="btn-primary coaster-sm-btn">',
                    nodeLabel: 'RELAX TRACK',
                    explanation:
                      'Fix any of the following:\n  Element has insufficient color contrast of 4.37 (foreground color: #000000, background color: #0277bd, font size: 7.8pt (10.4px), font weight: normal). Expected contrast ratio of 4.5:1',
                  },
                },
                {
                  node: {
                    type: 'node',
                    lhId: '1-4-BUTTON',
                    path: '1,HTML,1,BODY,3,MAIN,0,DIV,2,DIV,0,DIV,1,DIV,0,SECTION,0,DIV,0,DIV,0,BUTTON',
                    selector:
                      'section#panel-coaster-view > div.coaster-toolbar > div.coaster-btn-row > button#btn-coaster-ride',
                    boundingRect: {
                      top: 271,
                      bottom: 296,
                      left: 128,
                      right: 196,
                      width: 67,
                      height: 25,
                    },
                    snippet: '<button id="btn-coaster-ride" class="btn-primary coaster-sm-btn">',
                    nodeLabel: 'RIDE POV',
                    explanation:
                      'Fix any of the following:\n  Element has insufficient color contrast of 4.37 (foreground color: #000000, background color: #0277bd, font size: 7.8pt (10.4px), font weight: normal). Expected contrast ratio of 4.5:1',
                  },
                },
                {
                  node: {
                    type: 'node',
                    lhId: '1-5-SPAN',
                    path: '1,HTML,1,BODY,3,MAIN,0,DIV,2,DIV,0,DIV,1,DIV,0,SECTION,1,DIV,4,DIV,1,SPAN',
                    selector:
                      'section#panel-coaster-view > div.metrics-bar > div.metric-card > span#metric-coaster-zone',
                    boundingRect: {
                      top: 508,
                      bottom: 529,
                      left: 138,
                      right: 249,
                      width: 111,
                      height: 22,
                    },
                    snippet:
                      '<span class="metric-value" id="metric-coaster-zone" style="color: var(--color-success)">',
                    nodeLabel: 'SURFACE',
                    explanation:
                      'Fix any of the following:\n  Element has insufficient color contrast of 3.7 (foreground color: #0f8a5f, background color: #e7edf6, font size: 10.8pt (14.4px), font weight: bold). Expected contrast ratio of 4.5:1',
                  },
                  subItems: {
                    type: 'subitems',
                    items: [
                      {
                        relatedNode: {
                          type: 'node',
                          lhId: '1-6-DIV',
                          path: '1,HTML,1,BODY,3,MAIN,0,DIV,2,DIV,0,DIV,1,DIV,0,SECTION,1,DIV,4,DIV',
                          selector:
                            'div.dock-stack-body > section#panel-coaster-view > div.metrics-bar > div.metric-card',
                          boundingRect: {
                            top: 483,
                            bottom: 538,
                            left: 128,
                            right: 259,
                            width: 130,
                            height: 54,
                          },
                          snippet: '<div class="metric-card">',
                          nodeLabel: 'ZONE\nSURFACE',
                        },
                      },
                    ],
                  },
                },
              ],
              debugData: {
                type: 'debugdata',
                impact: 'serious',
                tags: [
                  'cat.color',
                  'wcag2aa',
                  'wcag143',
                  'TTv5',
                  'TT13.c',
                  'EN-301-549',
                  'EN-9.1.4.3',
                  'ACT',
                  'RGAAv4',
                  'RGAA-3.2.1',
                ],
              },
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          label: {
            id: 'label',
            title: 'Form elements do not have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: 0,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: '1-7-INPUT',
                    path: '1,HTML,1,BODY,3,MAIN,0,DIV,0,DIV,0,DIV,1,DIV,0,SECTION,6,DIV,1,INPUT',
                    selector:
                      'div.dock-stack-body > section#panel-track-ride > div.control-group > input#param-coaster-c',
                    boundingRect: {
                      top: 1000,
                      bottom: 1004,
                      left: 23,
                      right: 95,
                      width: 72,
                      height: 4,
                    },
                    snippet:
                      '<input type="range" id="param-coaster-c" min="0.2" max="3.0" step="0.1" value="1.0">',
                    nodeLabel:
                      'div.dock-stack-body > section#panel-track-ride > div.control-group > input#param-coaster-c',
                    explanation:
                      'Fix any of the following:\n  Element does not have an implicit (wrapped) <label>\n  Element does not have an explicit <label>\n  aria-label attribute does not exist or is empty\n  aria-labelledby attribute does not exist, references elements that do not exist or references elements that are empty\n  Element has no title attribute\n  Element has no placeholder attribute\n  Element\'s default semantics were not overridden with role="none" or role="presentation"',
                  },
                },
              ],
              debugData: {
                type: 'debugdata',
                impact: 'critical',
                tags: [
                  'cat.forms',
                  'wcag2a',
                  'wcag412',
                  'section508',
                  'section508.22.n',
                  'TTv5',
                  'TT5.c',
                  'EN-301-549',
                  'EN-9.4.1.2',
                  'ACT',
                  'RGAAv4',
                  'RGAA-11.1.1',
                ],
              },
            },
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'Browser errors were logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 0,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [
                {
                  source: 'network',
                  description:
                    'Failed to load resource: the server responded with a status of 403 ()',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/favicon.ico',
                    urlProvider: 'network',
                    line: 0,
                    column: 0,
                  },
                },
                {
                  source: 'network',
                  description:
                    'Failed to load resource: the server responded with a status of 403 ()',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/favicon.ico',
                    urlProvider: 'network',
                    line: 0,
                    column: 0,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://unpkg.com/three@0.160.0/build/three.module.js',
                    urlProvider: 'network',
                    line: 29123,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://unpkg.com/three@0.160.0/build/three.module.js',
                    urlProvider: 'network',
                    line: 29123,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://unpkg.com/three@0.160.0/build/three.module.js',
                    urlProvider: 'network',
                    line: 29123,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://unpkg.com/three@0.160.0/build/three.module.js',
                    urlProvider: 'network',
                    line: 29123,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://unpkg.com/three@0.160.0/build/three.module.js',
                    urlProvider: 'network',
                    line: 29123,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://unpkg.com/three@0.160.0/build/three.module.js',
                    urlProvider: 'network',
                    line: 29123,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://unpkg.com/three@0.160.0/build/three.module.js',
                    urlProvider: 'network',
                    line: 29123,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://unpkg.com/three@0.160.0/build/three.module.js',
                    urlProvider: 'network',
                    line: 29123,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://unpkg.com/three@0.160.0/build/three.module.js',
                    urlProvider: 'network',
                    line: 29123,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://unpkg.com/three@0.160.0/build/three.module.js',
                    urlProvider: 'network',
                    line: 29123,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://unpkg.com/three@0.160.0/build/three.module.js',
                    urlProvider: 'network',
                    line: 29123,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://unpkg.com/three@0.160.0/build/three.module.js',
                    urlProvider: 'network',
                    line: 29123,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description: 'THREE.WebGLRenderer: Error creating WebGL context.',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://unpkg.com/three@0.160.0/build/three.module.js',
                    urlProvider: 'network',
                    line: 28699,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description: 'THREE.WebGLRenderer: Error creating WebGL context.',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://unpkg.com/three@0.160.0/build/three.module.js',
                    urlProvider: 'network',
                    line: 28699,
                    column: 11,
                  },
                },
              ],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 0.79,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '07d363',
        url: 'https://games.cognotik.com/games/tic-tac-mole/',
        $url: 'https://games.cognotik.com/games/tic-tac-mole/',
        path: '/games/tic-tac-mole/',
        definition: { name: 'games-slug', path: '/games/tic-tac-mole/' },
      },
      reportId: '07d363',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/games/tic-tac-mole',
      artifactUrl: '/reports/games/tic-tac-mole',
      tasksTime: { inspectHtmlTask: 1797678952933, runLighthouseTask: 1797678980693 },
      seo: {
        favicon: './apple-touch-icon.png',
        og: {
          title: 'Tic-Tac-Mole',
          description:
            'Defend 4, 9, or 16 Tic-Tac-Toe boards at once as an unbeatable computer opponent pops up on a random board each turn. Block three-in-a-row before the countdown…',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 0,
        externalLinks: 0,
        htmlSize: 19778,
        title: 'Tic-Tac-Mole',
        description:
          'Defend 4, 9, or 16 Tic-Tac-Toe boards at once as an unbeatable computer opponent pops up on a random board each turn. Block three-in-a-row before the countdown…',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.89 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 1 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 1 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:22.841Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 0,
            scoreDisplayMode: 'metricSavings',
            numericValue: 2567.9891,
            numericUnit: 'millisecond',
            displayValue: 'Est savings of 2,570 ms',
            metricSavings: { LCP: 2550, FCP: 2550 },
            details: {
              type: 'opportunity',
              headings: [
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'wastedMs', valueType: 'timespanMs', label: 'Time Spent' },
              ],
              items: [
                { url: 'https://games.cognotik.com/games/tic-tac-mole/', wastedMs: 2567.9891 },
                { url: 'https://games.cognotik.com/games/tic-tac-mole/', wastedMs: 0 },
              ],
              overallSavingsMs: 2567.9891,
            },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 0,
            scoreDisplayMode: 'metricSavings',
            displayValue: '2 layout shifts found',
            metricSavings: { CLS: 0.17 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [{ score: 0.1690934169362304 }, { score: 0.001339463217363199 }],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 0.86,
            scoreDisplayMode: 'numeric',
            numericValue: 2663.4891,
            numericUnit: 'millisecond',
            displayValue: '2.7 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 0.7,
            scoreDisplayMode: 'numeric',
            numericValue: 0.1704328801535936,
            numericUnit: 'unitless',
            displayValue: '0.17',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.1704328801535936,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 934.9891,
            numericUnit: 'millisecond',
            displayValue: '0.9 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 0,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 21,
            numericUnit: 'millisecond',
            displayValue: '20 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 0.97,
            scoreDisplayMode: 'numeric',
            numericValue: 2669.3391,
            numericUnit: 'millisecond',
            displayValue: '2.7 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3000,
              items: [
                {
                  timing: 375,
                  timestamp: 1113966131144,
                  data: 'reports/games/tic-tac-mole/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 750,
                  timestamp: 1113966506144,
                  data: 'reports/games/tic-tac-mole/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1125,
                  timestamp: 1113966881144,
                  data: 'reports/games/tic-tac-mole/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1500,
                  timestamp: 1113967256144,
                  data: 'reports/games/tic-tac-mole/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1875,
                  timestamp: 1113967631144,
                  data: 'reports/games/tic-tac-mole/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2250,
                  timestamp: 1113968006144,
                  data: 'reports/games/tic-tac-mole/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2625,
                  timestamp: 1113968381144,
                  data: 'reports/games/tic-tac-mole/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3000,
                  timestamp: 1113968756144,
                  data: 'reports/games/tic-tac-mole/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1953.200078920499,
            numericUnit: 'millisecond',
            displayValue: '2.0 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors have a sufficient contrast ratio',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'No browser errors logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: { details: { items: [] }, displayValue: 0, score: 1 },
        },
        score: 0.97,
      },
    },
    {
      tasks: { runLighthouseTask: 'completed', inspectHtmlTask: 'completed' },
      route: {
        id: '98fd76',
        url: 'https://games.cognotik.com/games/troggle/',
        $url: 'https://games.cognotik.com/games/troggle/',
        path: '/games/troggle/',
        definition: { name: 'games-slug', path: '/games/troggle/' },
      },
      reportId: '98fd76',
      artifactPath:
        '/home/andrew/code/cognotik-sites/Games/.unlighthouse/games.cognotik.com/12c1/reports/games/troggle',
      artifactUrl: '/reports/games/troggle',
      tasksTime: { inspectHtmlTask: 1797678952978, runLighthouseTask: 1797678982113 },
      seo: {
        favicon: './apple-touch-icon.png',
        og: {
          title: 'Troggle',
          description:
            'Spin and peel apart a floating 3D cube of letters, tracing connected paths to spell hidden words. Score bigger for longer words and paths that dive deep…',
          image: 'https://games.cognotik.com/og-image.png',
        },
        internalLinks: 0,
        externalLinks: 0,
        htmlSize: 20337,
        title: 'Troggle — Tridimensional Boggle',
        description:
          'Spin and peel apart a floating 3D cube of letters, tracing connected paths to spell hidden words. Score bigger for longer words and paths that dive deep…',
      },
      report: {
        categories: [
          { key: 'performance', id: 'performance', title: 'Performance', score: 0.96 },
          { key: 'accessibility', id: 'accessibility', title: 'Accessibility', score: 0.91 },
          { key: 'best-practices', id: 'best-practices', title: 'Best Practices', score: 0.96 },
          { key: 'seo', id: 'seo', title: 'SEO', score: 1 },
        ],
        fetchTime: '2026-12-19T11:16:24.277Z',
        audits: {
          redirects: {
            id: 'redirects',
            title: 'Avoid multiple page redirects',
            description:
              'Redirects introduce additional delays before the page can be loaded. [Learn how to avoid page redirects](https://developer.chrome.com/docs/lighthouse/performance/redirects/).',
            score: 0,
            scoreDisplayMode: 'metricSavings',
            numericValue: 3773.6488,
            numericUnit: 'millisecond',
            displayValue: 'Est savings of 3,770 ms',
            metricSavings: { LCP: 3750, FCP: 3750 },
            details: {
              type: 'opportunity',
              headings: [
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'wastedMs', valueType: 'timespanMs', label: 'Time Spent' },
              ],
              items: [
                { url: 'https://games.cognotik.com/games/troggle/', wastedMs: 3773.6488 },
                { url: 'https://games.cognotik.com/games/troggle/', wastedMs: 0 },
              ],
              overallSavingsMs: 3773.6488,
            },
            guidanceLevel: 2,
          },
          'layout-shifts': {
            id: 'layout-shifts',
            title: 'Avoid large layout shifts',
            description:
              'These are the largest layout shifts observed on the page. Each table item represents a single layout shift, and shows the element that shifted the most. Below each item are possible root causes that led to the layout shift. Some of these layout shifts may not be included in the CLS metric value due to [windowing](https://web.dev/articles/cls#what_is_cls). [Learn how to improve CLS](https://web.dev/articles/optimize-cls)',
            score: 0,
            scoreDisplayMode: 'metricSavings',
            displayValue: '2 layout shifts found',
            metricSavings: { CLS: 0.129 },
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'extra' },
                  label: 'Element',
                },
                {
                  key: 'score',
                  valueType: 'numeric',
                  subItemsHeading: { key: 'cause', valueType: 'text' },
                  granularity: 0.001,
                  label: 'Layout shift score',
                },
              ],
              items: [{ score: 0.1008505467800729 }, { score: 0.02794653705953827 }],
            },
            guidanceLevel: 2,
          },
          'largest-contentful-paint': {
            id: 'largest-contentful-paint',
            title: 'Largest Contentful Paint',
            description:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more about the Largest Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-largest-contentful-paint/)',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 935.6488,
            numericUnit: 'millisecond',
            displayValue: '0.9 s',
            scoringOptions: { p10: 2500, median: 4000 },
          },
          'cumulative-layout-shift': {
            id: 'cumulative-layout-shift',
            title: 'Cumulative Layout Shift',
            description:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport. [Learn more about the Cumulative Layout Shift metric](https://web.dev/articles/cls).',
            score: 0.82,
            scoreDisplayMode: 'numeric',
            numericValue: 0.12879708383961117,
            numericUnit: 'unitless',
            displayValue: '0.129',
            scoringOptions: { p10: 0.1, median: 0.25 },
            details: {
              type: 'debugdata',
              items: [
                {
                  cumulativeLayoutShiftMainFrame: 0.12879708383961117,
                  newEngineResultDiffered: false,
                },
              ],
            },
          },
          'first-contentful-paint': {
            id: 'first-contentful-paint',
            title: 'First Contentful Paint',
            description:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 935.6488,
            numericUnit: 'millisecond',
            displayValue: '0.9 s',
            scoringOptions: { p10: 1800, median: 3000 },
          },
          'total-blocking-time': {
            id: 'total-blocking-time',
            title: 'Total Blocking Time',
            description:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more about the Total Blocking Time metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-total-blocking-time/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 2.999999999999943,
            numericUnit: 'millisecond',
            displayValue: '0 ms',
            scoringOptions: { p10: 200, median: 600 },
          },
          'max-potential-fid': {
            id: 'max-potential-fid',
            title: 'Max Potential First Input Delay',
            description:
              'The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more about the Maximum Potential First Input Delay metric](https://developer.chrome.com/docs/lighthouse/performance/lighthouse-max-potential-fid/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 55.999999999999886,
            numericUnit: 'millisecond',
            displayValue: '60 ms',
          },
          interactive: {
            id: 'interactive',
            title: 'Time to Interactive',
            description:
              'Time to Interactive is the amount of time it takes for the page to become fully interactive. [Learn more about the Time to Interactive metric](https://developer.chrome.com/docs/lighthouse/performance/interactive/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 1024.1488,
            numericUnit: 'millisecond',
            displayValue: '1.0 s',
          },
          'screenshot-thumbnails': {
            id: 'screenshot-thumbnails',
            title: 'Screenshot Thumbnails',
            description: 'This is what the load of your site looked like.',
            score: 1,
            scoreDisplayMode: 'informative',
            details: {
              type: 'filmstrip',
              scale: 3000,
              items: [
                {
                  timing: 375,
                  timestamp: 1113967405783,
                  data: 'reports/games/troggle/__screenshot-thumbnails__/0.jpeg',
                },
                {
                  timing: 750,
                  timestamp: 1113967780783,
                  data: 'reports/games/troggle/__screenshot-thumbnails__/1.jpeg',
                },
                {
                  timing: 1125,
                  timestamp: 1113968155783,
                  data: 'reports/games/troggle/__screenshot-thumbnails__/2.jpeg',
                },
                {
                  timing: 1500,
                  timestamp: 1113968530783,
                  data: 'reports/games/troggle/__screenshot-thumbnails__/3.jpeg',
                },
                {
                  timing: 1875,
                  timestamp: 1113968905783,
                  data: 'reports/games/troggle/__screenshot-thumbnails__/4.jpeg',
                },
                {
                  timing: 2250,
                  timestamp: 1113969280783,
                  data: 'reports/games/troggle/__screenshot-thumbnails__/5.jpeg',
                },
                {
                  timing: 2625,
                  timestamp: 1113969655783,
                  data: 'reports/games/troggle/__screenshot-thumbnails__/6.jpeg',
                },
                {
                  timing: 3000,
                  timestamp: 1113970030783,
                  data: 'reports/games/troggle/__screenshot-thumbnails__/7.jpeg',
                },
              ],
            },
          },
          'speed-index': {
            id: 'speed-index',
            title: 'Speed Index',
            description:
              'Speed Index shows how quickly the contents of a page are visibly populated. [Learn more about the Speed Index metric](https://developer.chrome.com/docs/lighthouse/performance/speed-index/).',
            score: 1,
            scoreDisplayMode: 'numeric',
            numericValue: 935.6488,
            numericUnit: 'millisecond',
            displayValue: '0.9 s',
            scoringOptions: { p10: 3387, median: 5800 },
          },
          'color-contrast': {
            id: 'color-contrast',
            title: 'Background and foreground colors do not have a sufficient contrast ratio.',
            description:
              'Low-contrast text is difficult or impossible for many users to read. [Learn how to provide sufficient color contrast](https://dequeuniversity.com/rules/axe/4.14/color-contrast).',
            score: 0,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: '1-1-SPAN',
                    path: '1,HTML,1,BODY,1,DIV,0,DIV,0,HEADER,1,DIV,2,SPAN',
                    selector:
                      'div.top-chrome > header.topbar > div.board-meta-wrap > span#difficulty-badge',
                    boundingRect: {
                      top: 15,
                      bottom: 37,
                      left: 221,
                      right: 294,
                      width: 73,
                      height: 21,
                    },
                    snippet:
                      '<span id="difficulty-badge" class="mode-badge diff-badge" aria-label="Difficulty">',
                    nodeLabel: 'NORMAL',
                    explanation:
                      'Fix any of the following:\n  Element has insufficient color contrast of 4.42 (foreground color: #7041a0, background color: #cec9e0, font size: 8.2pt (10.88px), font weight: bold). Expected contrast ratio of 4.5:1',
                  },
                },
              ],
              debugData: {
                type: 'debugdata',
                impact: 'serious',
                tags: [
                  'cat.color',
                  'wcag2aa',
                  'wcag143',
                  'TTv5',
                  'TT13.c',
                  'EN-301-549',
                  'EN-9.1.4.3',
                  'ACT',
                  'RGAAv4',
                  'RGAA-3.2.1',
                ],
              },
            },
          },
          'heading-order': {
            id: 'heading-order',
            title: 'Heading elements appear in a sequentially-descending order',
            description:
              'Properly ordered headings that do not skip levels convey the semantic structure of the page, making it easier to navigate and understand when using assistive technologies. [Learn more about heading order](https://dequeuniversity.com/rules/axe/4.14/heading-order).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          label: {
            id: 'label',
            title: 'Form elements have associated labels',
            description:
              'Labels ensure that form controls are announced properly by assistive technologies, like screen readers. [Learn more about form element labels](https://dequeuniversity.com/rules/axe/4.14/label).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'node',
                  valueType: 'node',
                  subItemsHeading: { key: 'relatedNode', valueType: 'node' },
                  label: 'Failing Elements',
                },
              ],
              items: [],
            },
          },
          'image-alt': {
            id: 'image-alt',
            title: 'Image elements have `[alt]` attributes',
            description:
              'Informative elements should aim for short, descriptive alternate text. Decorative elements can be ignored with an empty alt attribute. [Learn more about the `alt` attribute](https://dequeuniversity.com/rules/axe/4.14/image-alt).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'link-name': {
            id: 'link-name',
            title: 'Links have a discernible name',
            description:
              'Link text (and alternate text for images, when used as links) that is discernible, unique, and focusable improves the navigation experience for screen reader users. [Learn how to make links accessible](https://dequeuniversity.com/rules/axe/4.14/link-name).',
            score: null,
            scoreDisplayMode: 'notApplicable',
          },
          'errors-in-console': {
            id: 'errors-in-console',
            title: 'Browser errors were logged to the console',
            description:
              'Errors logged to the console indicate unresolved problems. They can come from network request failures and other browser concerns. [Learn more about this errors in console diagnostic audit](https://developer.chrome.com/docs/lighthouse/best-practices/errors-in-console/)',
            score: 0,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'sourceLocation', valueType: 'source-location', label: 'Source' },
                { key: 'description', valueType: 'code', label: 'Description' },
              ],
              items: [
                {
                  source: 'exception',
                  description:
                    'Error: THREE.WebGLRenderer: Error creating WebGL context.\n    at new WebGLRenderer (https://games.cognotik.com/lib/xr/vendor/three/three.module.js:16458:13)\n    at new View (https://games.cognotik.com/games/troggle/js/view/renderer.js:18:21)\n    at https://games.cognotik.com/games/troggle/js/main.js:186:14',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.module.js',
                    urlProvider: 'network',
                    line: 16457,
                    column: 12,
                  },
                },
                {
                  source: 'exception',
                  description:
                    'Error: THREE.WebGLRenderer: Error creating WebGL context.\n    at new WebGLRenderer (https://games.cognotik.com/lib/xr/vendor/three/three.module.js:16458:13)\n    at new View (https://games.cognotik.com/games/troggle/js/view/renderer.js:18:21)\n    at https://games.cognotik.com/games/troggle/js/main.js:186:14',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.module.js',
                    urlProvider: 'network',
                    line: 16457,
                    column: 12,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: A WebGL context could not be created. Reason:  Could not create a WebGL context, VENDOR = 0xffff, DEVICE = 0xffff, GL_VENDOR = Disabled, GL_RENDERER = Disabled, Sandboxed = yes, Optimus = no, AMD switchable = no, Reset notification strategy = 0x0000, ErrorMessage = BindToCurrentSequence failed: .',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: THREE.WebGLRenderer: Error creating WebGL context.',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
                {
                  source: 'console.error',
                  description:
                    'THREE.WebGLRenderer: THREE.WebGLRenderer: Error creating WebGL context.',
                  sourceLocation: {
                    type: 'source-location',
                    url: 'https://games.cognotik.com/lib/xr/vendor/three/three.core.js',
                    urlProvider: 'network',
                    line: 2060,
                    column: 11,
                  },
                },
              ],
            },
          },
          'inspector-issues': {
            id: 'inspector-issues',
            title: 'No issues in the `Issues` panel in Chrome Devtools',
            description:
              'Issues logged to the `Issues` panel in Chrome Devtools indicate unresolved problems. They can come from network request failures, insufficient security controls, and other browser concerns. Open up the Issues panel in Chrome DevTools for more details on each issue.',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                {
                  key: 'issueType',
                  valueType: 'text',
                  subItemsHeading: { key: 'url', valueType: 'url' },
                  label: 'Issue type',
                },
              ],
              items: [],
            },
          },
          'image-size-responsive': {
            id: 'image-size-responsive',
            title: 'Serves images with appropriate resolution',
            description:
              'Image natural dimensions should be proportional to the display size and the pixel ratio to maximize image clarity. [Learn how to provide responsive images](https://web.dev/articles/serve-responsive-images).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                { key: 'displayedSize', valueType: 'text', label: 'Displayed size' },
                { key: 'actualSize', valueType: 'text', label: 'Actual size' },
                { key: 'expectedSize', valueType: 'text', label: 'Expected size' },
              ],
              items: [],
            },
          },
          'image-aspect-ratio': {
            id: 'image-aspect-ratio',
            title: 'Displays images with correct aspect ratio',
            description:
              'Image display dimensions should match natural aspect ratio. [Learn more about image aspect ratio](https://developer.chrome.com/docs/lighthouse/best-practices/image-aspect-ratio/).',
            score: 1,
            scoreDisplayMode: 'binary',
            details: {
              type: 'table',
              headings: [
                { key: 'node', valueType: 'node', label: '' },
                { key: 'url', valueType: 'url', label: 'URL' },
                {
                  key: 'displayedAspectRatio',
                  valueType: 'text',
                  label: 'Aspect Ratio (Displayed)',
                },
                { key: 'actualAspectRatio', valueType: 'text', label: 'Aspect Ratio (Actual)' },
              ],
              items: [],
            },
          },
          'is-crawlable': {
            id: 'is-crawlable',
            title: 'Page isn’t blocked from indexing',
            description:
              "Search engines are unable to include your pages in search results if they don't have permission to crawl them. [Learn more about crawler directives](https://developer.chrome.com/docs/lighthouse/seo/is-crawlable/).",
            score: 1,
            scoreDisplayMode: 'binary',
            warnings: [],
            details: {
              type: 'table',
              headings: [{ key: 'source', valueType: 'code', label: 'Blocking Directive Source' }],
              items: [],
            },
          },
        },
        computed: {
          imageIssues: { details: { items: [] }, displayValue: 0, score: 1 },
          ariaIssues: {
            details: {
              items: [
                {
                  node: {
                    type: 'node',
                    lhId: '1-0-DIV',
                    path: '1,HTML,1,BODY,4,DIV',
                    selector: 'body > div#sr-board',
                    boundingRect: {
                      top: 822,
                      bottom: 823,
                      left: -1,
                      right: 0,
                      width: 1,
                      height: 1,
                    },
                    snippet: '<div id="sr-board" class="sr-only" aria-label="Board contents">',
                    nodeLabel: 'Board contents',
                    explanation:
                      'Fix all of the following:\n  aria-label attribute cannot be used on "div" elements with no valid role attribute.',
                  },
                },
              ],
            },
            displayValue: 1,
            score: 0,
          },
        },
        score: 0.96,
      },
    },
  ],
  scanMeta: {
    favicon: 'favicon-32.png',
    monitor: {
      status: 'completed',
      timeRunning: 49254,
      doneTargets: 72,
      allTargets: 72,
      donePercStr: '100',
      errorPerc: '0.00',
      timeRemaining: 0,
      pagesPerSecond: '1.46',
      cpuUsage: '8.6%',
      memoryUsage: '19.9%',
      workers: 14,
    },
    routes: 36,
    score: 0.9849999999999999,
  },
  options: {
    client: {
      groupRoutesKey: 'route.definition.name',
      columns: {
        overview: [
          { label: 'Screenshot Timeline', key: 'report.audits.screenshot-thumbnails', cols: 6 },
        ],
        performance: [
          {
            cols: 1,
            label: 'FCP',
            tooltip:
              'First Contentful Paint marks the time at which the first text or image is painted. [Learn more about the First Contentful Paint metric](https://developer.chrome.com/docs/lighthouse/performance/first-contentful-paint/).',
            key: 'report.audits.first-contentful-paint',
            sortKey: 'numericValue',
          },
          {
            cols: 2,
            label: 'LCP',
            tooltip:
              'Largest Contentful Paint marks the time at which the largest text or image is painted. [Learn more](https://web.dev/lighthouse-largest-contentful-paint/)',
            key: 'report.audits.largest-contentful-paint',
            sortKey: 'numericValue',
          },
          {
            cols: 2,
            label: 'CLS',
            tooltip:
              'Cumulative Layout Shift measures the movement of visible elements within the viewport.',
            sortKey: 'numericValue',
            key: 'report.audits.cumulative-layout-shift',
          },
          {
            cols: 1,
            label: 'FID',
            warning: true,
            tooltip:
              'Warning: This is deprecated in favour if INP which is not yet supported by Unlighthouse. The maximum potential First Input Delay that your users could experience is the duration of the longest task. [Learn more](https://web.dev/lighthouse-max-potential-fid/).',
            sortKey: 'numericValue',
            key: 'report.audits.max-potential-fid',
          },
          {
            cols: 1,
            label: 'TBT',
            tooltip:
              'Sum of all time periods between FCP and Time to Interactive, when task length exceeded 50ms, expressed in milliseconds. [Learn more](https://web.dev/lighthouse-total-blocking-time/).',
            sortKey: 'numericValue',
            key: 'report.audits.total-blocking-time',
          },
          {
            cols: 1,
            label: 'SI',
            sortKey: 'numericValue',
            tooltip:
              'The speed index is a page load performance metric that shows you how quickly the contents of a page are visibly populated. [Learn more](https://web.dev/speed-index/).',
            key: 'report.audits.speed-index',
          },
        ],
        accessibility: [
          {
            cols: 3,
            label: 'Color Contrast',
            tooltip: 'Background and foreground colors do not have a sufficient contrast ratio.',
            sortKey: 'length:details.items',
            key: 'report.audits.color-contrast',
          },
          {
            cols: 1,
            label: 'Headings',
            tooltip: 'Heading elements appear in a sequentially-descending order',
            sortKey: 'length:details.items',
            key: 'report.audits.heading-order',
          },
          {
            cols: 1,
            label: 'ARIA',
            tooltip: 'An aggregate of all ARIA audits.',
            sortKey: 'displayValue',
            sortable: true,
            key: 'report.computed.ariaIssues',
          },
          {
            cols: 1,
            label: 'Labels',
            tooltip: 'Form elements have associated labels',
            sortKey: 'length:details.items',
            key: 'report.audits.label',
          },
          {
            cols: 1,
            label: 'Image Alts',
            tooltip: 'Image elements have [alt] attributes',
            sortKey: 'length:details.items',
            key: 'report.audits.image-alt',
          },
          {
            cols: 1,
            label: 'Link Names',
            tooltip: 'Links do not have a discernible name',
            sortKey: 'length:details.items',
            key: 'report.audits.link-name',
          },
        ],
        'best-practices': [
          {
            cols: 2,
            label: 'Errors',
            tooltip: 'No browser errors logged to the console',
            sortKey: 'length:details.items',
            key: 'report.audits.errors-in-console',
          },
          {
            cols: 2,
            label: 'Inspector Issues',
            tooltip: 'No issues in the `Issues` panel in Chrome Devtools',
            sortKey: 'length:details.items',
            key: 'report.audits.inspector-issues',
          },
          {
            cols: 2,
            label: 'Images Responsive',
            tooltip: 'Serves images with appropriate resolution',
            sortKey: 'length:details.items',
            key: 'report.audits.image-size-responsive',
          },
          {
            cols: 2,
            label: 'Image Aspect Ratio',
            tooltip: 'Displays images with correct aspect ratio',
            sortKey: 'length:details.items',
            key: 'report.audits.image-aspect-ratio',
          },
        ],
        seo: [
          {
            cols: 1,
            label: 'Indexable',
            tooltip: 'Page isn’t blocked from indexing',
            key: 'report.audits.is-crawlable',
          },
          { cols: 1, label: 'Internal link', sortable: true, key: 'seo.internalLinks' },
          { cols: 1, label: 'External link', sortable: true, key: 'seo.externalLinks' },
          { cols: 2, label: 'Description', key: 'seo.description' },
          { cols: 2, label: 'Share Image', key: 'seo.og.image' },
        ],
      },
    },
    site: 'https://games.cognotik.com',
    websocketUrl: 'ws://localhost:5678/api/ws',
    lighthouseOptions: {
      onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'],
    },
    scanner: {
      customSampling: {},
      ignoreI18nPages: true,
      maxRoutes: 200,
      skipJavascript: true,
      samples: 1,
      throttle: true,
      crawler: false,
      dynamicSampling: 8,
      sitemap: ['https://games.cognotik.com/sitemap.xml'],
      robotsTxt: true,
      device: 'mobile',
      exclude: ['/cdn-cgi/*'],
      _robotsTxtRules: [
        { pattern: '/manifest-editor.html', allow: false },
        { pattern: '/offline.html', allow: false },
        { pattern: '/node_modules/', allow: false },
        { pattern: '/test/', allow: false },
        { pattern: '/e2e/', allow: false },
        { pattern: '/scripts/', allow: false },
        { pattern: '/packages/', allow: false },
        { pattern: '/server/', allow: false },
        { pattern: '/terraform/', allow: false },
        { pattern: '/docs/', allow: false },
        { pattern: '/package.json', allow: false },
        { pattern: '/package-lock.json', allow: false },
        { pattern: '/', allow: true },
      ],
    },
    routerPrefix: '/',
    apiUrl: 'http://localhost:5678/api',
  },
};
