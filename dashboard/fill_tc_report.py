#!/usr/bin/env python3
"""
일일점검_TC 문서 템플릿에 자동화 결과(PASS/FAIL/ABORTED)를 채워 넣는다.

stdin으로 아래 형태의 JSON을 받는다:
{
  "templatePath": "...",
  "outputPath": "...",
  "results": [{"tcId": "Log_01", "result": "FAIL"}, ...]
}
result는 PASS / FAIL / ABORTED 중 하나. ABORTED는 "이번 일일점검 큐에 포함되지
않아 실행되지 않은 TC"를 뜻하며, 어떤 TC_ID들이 ABORTED 대상인지는
호출 쪽(server.ts)에서 결정해 results에 담아 넘긴다.

exceljs는 이 파일의 레거시 VML 셀 코멘트(주석) 구조를 읽지 못해 로드 단계에서
바로 에러가 나기 때문에(worksheet-xform reconcile), 이 파일만 openpyxl로 처리한다.
"""
import json
import sys

from openpyxl import load_workbook
from openpyxl.styles import Font, PatternFill

SHEET_NAME = '일일점검'
RESULT_COL = 14  # N: 테스트 결과(AOS)

STYLES = {
    'PASS': (Font(name='맑은 고딕', charset=129, color='FF006100'), PatternFill(fill_type='solid', fgColor='FFC6EFCE')),
    'FAIL': (Font(name='맑은 고딕', charset=129, color='FF9C0006'), PatternFill(fill_type='solid', fgColor='FFFFC7CE')),
    'ABORTED': (Font(name='맑은 고딕', charset=129, color='FF9C6500'), PatternFill(fill_type='solid', fgColor='FFFFEB9C')),
}


def main():
    payload = json.load(sys.stdin)
    template_path = payload['templatePath']
    output_path = payload['outputPath']
    results = payload.get('results', [])

    wb = load_workbook(template_path)
    ws = wb[SHEET_NAME]

    row_by_tc_id = {}
    for row in ws.iter_rows(min_row=1, max_row=ws.max_row):
        tc_id = row[0].value
        if isinstance(tc_id, str) and tc_id.startswith('Log_'):
            row_by_tc_id[tc_id] = row[0].row

    not_found = []
    for item in results:
        tc_id = item['tcId']
        result = item['result']
        row = row_by_tc_id.get(tc_id)
        if row is None:
            not_found.append(tc_id)
            continue

        cell = ws.cell(row=row, column=RESULT_COL, value=result)
        font, fill = STYLES.get(result, STYLES['ABORTED'])
        cell.font = font
        cell.fill = fill

    wb.save(output_path)
    print(json.dumps({'ok': True, 'outputPath': output_path, 'notFound': not_found}))


if __name__ == '__main__':
    main()
