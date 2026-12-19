// Renders the Cucumber JSON in reports/ into a static site under site/:
// index.html plus one page per feature.
import { generate } from 'multiple-cucumber-html-reporter';

await generate({
  jsonDir: './reports/',
  reportPath: './site/',
  reportName: 'Checkout service - acceptance scenarios',
  displayDuration: true,
  metadata: { device: 'docs runner', platform: { name: 'linux' } },
});
