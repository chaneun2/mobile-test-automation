describe('롯데카드 카드신청 테스트', () => {

  before(async () => {
    await driver.activateApp('com.lcacApp');
    await driver.pause(3000);
  });

  it('1. 앱이 정상적으로 실행되어야 한다', async () => {
    const packageName = await driver.getCurrentPackage();
    console.log('현재 패키지:', packageName);
    expect(packageName).toContain('lcacApp');
  });

  it('2. 돋보기 아이콘 클릭 (카드 검색 화면으로 이동)', async () => {
    const searchBtn = await $('//androidx.compose.ui.platform.ComposeView[@resource-id="com.lcacApp:id/cv_main_header"]/android.view.View/android.view.View/android.view.View[4]');
    await searchBtn.click();
    await driver.pause(2000);
    console.log('돋보기 클릭 완료');
  });

  it('3. 검색창에 신용카드 입력', async () => {
    const searchInput = await $('//android.widget.EditText');
    await searchInput.click();
    await searchInput.setValue('신용카드');
    await driver.pause(2000);
    console.log('신용카드 입력 완료');
  });

  it('4. 검색 결과 클릭', async () => {
    const resultBtn = await $('//android.view.View[@resource-id="loca-app"]/android.view.View[2]/android.view.View/android.view.View/android.view.View/android.widget.Image[2]');
    await resultBtn.click();
    await driver.pause(2000);
    console.log('검색 결과 클릭 완료');
  });

  it('5. 신용카드 텍스트 클릭', async () => {
    const creditCardBtn = await $('//android.widget.TextView[@text="신용카드"]');
    await creditCardBtn.click();
    await driver.pause(2000);
    console.log('신용카드 클릭 완료');
  });

  it('6. 디지로카 City Edition 카드 클릭', async () => {
    const cardBtn = await $('//android.widget.Button[@text="내멋대로 내맘대로 카드라이프 디지로카 City Edition"]');
    await cardBtn.click();
    await driver.pause(2000);
    console.log('디지로카 City Edition 클릭 완료');
  });

  it('7. 디지로카 Las Vegas 카드 클릭', async () => {
    const cardBtn = await $('//android.view.View[@resource-id="credit-card-info-sub-main-popup-layer"]/android.view.View/android.view.View/android.view.View[3]');
    await cardBtn.click();
    await driver.pause(2000);
    console.log('디지로카 Las Vegas 클릭 완료');
  });

  it('8. 카드 신청 버튼 클릭', async () => {
    const applyBtn = await $('//android.widget.Button[@text="카드 신청"]');
    await applyBtn.click();
    await driver.pause(2000);
    console.log('카드 신청 버튼 클릭 완료');
  });

});
