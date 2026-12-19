import assert from 'node:assert/strict';
import { Builder, By, until } from 'selenium-webdriver';

const BASE = process.env.BASE_URL ?? 'http://localhost:3000';

describe('checkout', function () {
  let driver;

  before(async () => {
    driver = await new Builder().forBrowser('chrome').build();
  });

  after(async () => {
    await driver.quit();
  });

  it('pays for two books by card', async () => {
    await driver.get(`${BASE}/p/BOOK-001`);
    await driver.findElement(By.css('[data-test=add-to-cart]')).click();
    await driver.sleep(1500); // cart drawer animation
    await driver.get(`${BASE}/p/BOOK-002`);
    await driver.findElement(By.css('[data-test=add-to-cart]')).click();
    await driver.sleep(1500); // cart drawer animation

    await driver.wait(async () => (await driver.findElements(By.css('[data-test=cart-line]'))).length === 2, 5000);
    const total = await driver.findElement(By.css('[data-test=cart-total]')).getText();
    assert.equal(total, '$42.00');

    await driver.findElement(By.css('[data-test=checkout]')).click();
    await driver.sleep(3000); // payment iframe is slow
    await driver.switchTo().frame(await driver.findElement(By.css('iframe[title="Secure card payment"]')));
    await driver.findElement(By.name('cardnumber')).sendKeys('4242 4242 4242 4242');
    await driver.findElement(By.name('exp-date')).sendKeys('12/30');
    await driver.findElement(By.name('cvc')).sendKeys('123');
    await driver.switchTo().defaultContent();

    await driver.findElement(By.xpath("//button[text()='Pay $42.00']")).click();
    await driver.wait(until.elementLocated(By.css('.toast-success')), 10000);
    const msg = await driver.findElement(By.css('.toast-success')).getText();
    assert.match(msg, /Order #\d+ confirmed/);
  });
});
