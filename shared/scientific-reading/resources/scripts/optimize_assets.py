"""Keep referenced original assets and locally rerender compact images without altering analysis."""
import argparse
import copy
import json
from pathlib import Path
from extract_figures import extract
from migrate import migrate


def referenced_assets(data, keep_all=False):
    result=copy.deepcopy(data)
    if keep_all:return result
    used=set()
    def visit(value):
        if isinstance(value,dict):
            for key,child in value.items():
                if key=='reference_id':used.add(child)
                elif key in {'reference_ids','figure_reference_ids'}:used.update(child)
                elif key not in {'figure_registry','inline_references'}:visit(child)
        elif isinstance(value,list):
            for item in value:visit(item)
    visit(result)
    result['inline_references']=[ref for ref in result['inline_references'] if ref['id'] in used]
    ids={ref['figure_id'] for ref in result['inline_references']}
    result['figure_registry']=[fig for fig in result['figure_registry'] if fig['id'] in ids]
    return result


def optimize(data, source_files, base_dir, quality=82, max_dimension=1600, keep_all=False):
    result=referenced_assets(migrate(data),keep_all)
    figures=copy.deepcopy(result['figure_registry'])
    for figure in figures:figure.pop('image',None)
    # Existing Figure bounds already include reviewed context; avoid repeated expansion.
    registry=extract({'source_files':source_files,'figures':figures,'padding_points':0,
      'dpi':144,'image_format':'jpeg','jpeg_quality':quality,'max_dimension':max_dimension},base_dir)
    old={figure['id']:figure for figure in result['figure_registry']}
    for figure in registry:
        if figure['extraction_status']=='unavailable':
            raise ValueError('Compression failed for '+figure['id']+'. Original input has not been changed.')
        figure['extraction_status']=old[figure['id']]['extraction_status']
        figure['note']+=' Re-encoded for compact viewing; check fine text at final display size.'
    result['figure_registry']=registry
    return result


if __name__=='__main__':
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('graph',type=Path);parser.add_argument('sources',type=Path);parser.add_argument('output',type=Path)
    parser.add_argument('--quality',type=int,default=82);parser.add_argument('--max-dimension',type=int,default=1600)
    parser.add_argument('--keep-all',action='store_true')
    args=parser.parse_args()
    if args.output.resolve() in {args.graph.resolve(),args.sources.resolve()}:parser.error('Output must differ from inputs')
    original=json.loads(args.graph.read_text(encoding='utf-8-sig'))
    sources=json.loads(args.sources.read_text(encoding='utf-8-sig'))
    result=optimize(original,sources,args.sources.parent,args.quality,args.max_dimension,args.keep_all)
    args.output.write_text(json.dumps(result,ensure_ascii=False,separators=(',',':')),encoding='utf-8')
    print(f"Original assets {len(original['figure_registry'])}; retained {len(result['figure_registry'])}; graph bytes {args.output.stat().st_size}")
