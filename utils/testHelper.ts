console.log('runStep loaded');

export async function runStep(
  title: string,
  action: () => Promise<void>
) {
  const start = Date.now();

  console.log('\n========================================');
  console.log(`▶ START : ${title}`);
  console.log('========================================');

  try {
    await action();

    const elapsed = Date.now() - start;

    console.log(`✅ PASS : ${title}`);
    console.log(`⏱ 실행시간 : ${elapsed}ms`);
  } catch (err) {
    const elapsed = Date.now() - start;

    console.log(`❌ FAIL : ${title}`);
    console.log(`⏱ 실행시간 : ${elapsed}ms`);

    throw err;
  }
}
