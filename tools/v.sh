"$CLAUDE_CODE_EXECPATH" plugin validate mod 2>&1 | sed '/Plugin directory checks/,$d' | grep -i "shader\|error\|✘\|cost" | cut -c1-700
