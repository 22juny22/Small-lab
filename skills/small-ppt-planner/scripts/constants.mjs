// small-ppt-planner 공통 어휘. schemas/deck-plan.schema.json 과 같은 값을 쓴다.
export const MODES=['auto','progress','research','paper','proposal','lecture','defense','revise'];
export const SOURCE_KINDS=['scientific_evidence','user_experimental_data','literature_reference','equipment_documentation','design_reference','user_instruction','previous_presentation'];
export const EVIDENCE_KINDS=['scientific_evidence','user_experimental_data','literature_reference','equipment_documentation'];
export const CLAIM_STATUS=['observation','literature_result','interpretation','hypothesis','plan','textbook'];
export const ASSET_KINDS=['user_figure','user_data_graph','literature_figure','table','equation','schematic','graphical_abstract','photo'];
export const ASSET_STATUS=['available','to_produce','requested'];
export const SLIDE_ROLES=['title','progress_overview','introduction','research_question','method','result','comparison','discussion','summary','future_work','section_divider','backup','qna','acknowledgement'];
export const LAYOUTS=['title_with_image','topic_list','figure_left_text_right','figure_top_text_bottom','center_figure','multi_panel_grid','left_right_comparison','process_flow','equation_with_graph','text_with_callout','table_with_text'];
export const REGION_KINDS=['figure','text','callout','equation','table','caption','label'];
export const TEAMS={literature:'문헌팀',writing:'논문 작성팀',figures:'그림 제작팀',experiment:'실험·분석팀',presentation:'발표 제작팀',operations:'행정·일정팀'};
export const CANVAS={'4:3':[10,7.5],'16:9':[13.333,7.5]};
export const HEADER_BOTTOM=1.15; // 연구실 템플릿 머리말(번호 원·제목·부제) 아래부터 본문
export const SCRIPT_GLYPHS=/[²³¹⁰-₟]/;
