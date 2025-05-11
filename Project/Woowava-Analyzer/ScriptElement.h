#ifndef SCRIPT_ELEMENT_H
#define SCRIPT_ELEMENT_H

#include "EnumScriptElementType.h"

class ScriptElement {
public:
    ScriptElement(ScriptElementType type);

    ScriptElementType getType() const;

private:
    ScriptElementType type_;
};

#endif
