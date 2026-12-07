"""The user's journal-only visible reference grammar."""
def journal_reference(journal,year,volume,pages):
 return [{'text':journal,'italic':True,'color':'808080'},{'text':' ','color':'808080'},{'text':str(year),'bold':True,'color':'808080'},{'text':', ','color':'808080'},{'text':str(volume),'italic':True,'color':'808080'},{'text':', '+str(pages)+'.','color':'808080'}]
