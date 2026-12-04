# Small Lab

Windows�� 2D ���� ���ǽ��� ���� ������ �����ϴ� Small Lab ��ų�Դϴ�.

## ����

`dist/SmallLab.exe`�� �����ϼ���. Windows�� .NET Framework 4.x�� ����ϸ� ���� npm/Python ��ġ�� �ʿ����� �ʽ��ϴ�.

7�� �� 24���� �Ѱ��� 1���� �����߽��ϴ�. ó������ �Ѱ��ڿ� Scientific Reader�� ��ġ�˴ϴ�. å���̳� ������ ���ܿ��� ����� �����ϸ� �̸�, Chat/Codex, �𵨸�, �۾� ����, ����, ���¿� ��ġ�� ������ �� �ֽ��ϴ�. �� å�󿡼� ����� �߰��� �� �ֽ��ϴ�.

�� ������ **���ǽ� ȭ��� ���� ���� ��**�Դϴ�. ChatGPT/Codex �α���, �� ����, API ȣ���� ������� �ʾҽ��ϴ�. �𵨸��� �����Ӱ� �Է��ϴ� �������̸� ���� ���� �𵨷� �������� �ʽ��ϴ�. �۾� ���ü��� Markdown���� ������ ����� �� �ֽ��ϴ�. AI�� ���� ���� ��ó�� �ڵ����� ���¸� �ٹ��� �ʽ��ϴ�.

���´� `%LOCALAPPDATA%\SmallLab\office-state.json`�� ����˴ϴ�. ���� ���� ������ ������ `SmallLab.exe --state C:\path\office-state.json`���� �����ϼ���. �ܺ� ������ 2�� �������� �ݿ��˴ϴ�. ���� ���� ���ϰ� �۾� ������ �� ����ҿ� �ø��� �ʽ��ϴ�.

## ��ų ����

- `skills/small-lab/SKILL.md`: �Ѱ� ����, ���� ���ް� ����, ���� ���
- `skills/small-lab/scientific-reading/SKILL.md`: ���� Scientific Reading ��ü ��ɰ� ���� ���ҽ�
- ���� ��Ʈ�� `SKILL.md`, `assets`, `references`, `scripts`�� ���� Scientific Reader ��ο��� ȣȯ�� ���� ����

���� Scientific Reading�� ���� ������ �״�� �����մϴ�. ��ü ������ �Բ� ����ϼ���. GitHub�� �����ϴ� �Ͱ� ChatGPT ���� ��ų�� ��ġ�ϴ� ���� �����Դϴ�.

## ���߰� Ȯ��

`powershell -File scripts/build.ps1 -Test`�� �����ϰ� ��ü ������ �����մϴ�. ������ 25�����ʱ� 2��, �ѱ� ���� ����� �� �������� Ȯ���ϸ� `dist/office-preview.png`�� ����ϴ�.

���� ����Ⱑ ������ ���¸� �ݿ��Ϸ��� `scripts/update-office.ps1 -Id literature-1 -Status working -Task '���� ������ SI ����' -Location desk`�� ����ϼ���. �� ������ ���¸� �ٲٸ� AI�� �������� �ʽ��ϴ�.
