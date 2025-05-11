#include "ScriptElement.h"

ScriptElement::ScriptElement(ScriptElementType type) : type_(type) {}

ScriptElementType ScriptElement::getType() const {
    return type_;
}
