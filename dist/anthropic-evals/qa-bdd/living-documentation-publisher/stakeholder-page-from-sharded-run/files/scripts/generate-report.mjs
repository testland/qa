import { generate } from 'multiple-cucumber-html-reporter';

await generate({
  jsonDir: './reports/',
  reportPath: './site/',
  reportName: 'Checkout service - acceptance scenarios',
  pageTitle: 'Checkout acceptance status',
  displayDuration: true,
  metadata: { device: 'CI runner', platform: { name: 'ubuntu' } },
});
